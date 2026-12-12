import { randomUUID } from 'crypto';
import { Router } from 'express';
import multer from 'multer';
import { v2 as cloudinary } from 'cloudinary';
import { authMiddleware } from '../middleware/auth.middleware';

const uploadRoute = Router();

const extensions: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

const cloudinaryConfigurado = Boolean(
  process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET,
);

if (cloudinaryConfigurado) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
}

// Upload em memória: o arquivo vai direto para o Cloudinary e não ocupa o disco do servidor.
const uploader = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, callback) => {
    if (!extensions[file.mimetype]) {
      callback(new Error('Formato inválido. Envie JPEG, PNG, WEBP ou GIF.'));
      return;
    }
    callback(null, true);
  },
});

uploadRoute.post('/', authMiddleware, (req, res) => {
  if (!cloudinaryConfigurado) {
    return res.status(503).json({
      message:
        'Armazenamento de imagens não configurado. Defina CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY e CLOUDINARY_API_SECRET no .env do backend.',
    });
  }

  uploader.single('imagem')(req, res, async error => {
    if (error) {
      const status = error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
      return res.status(status).json({ message: error.message });
    }
    if (!req.file) {
      return res.status(400).json({ message: 'Envie um arquivo no campo imagem.' });
    }

    const arquivo = req.file;

    try {
      const result = await new Promise<import('cloudinary').UploadApiResponse>((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder: 'melhor-idade',
            public_id: randomUUID(),
            resource_type: 'image',
          },
          (erroUpload, upload) => {
            if (erroUpload || !upload) {
              reject(erroUpload ?? new Error('Resposta vazia do Cloudinary.'));
              return;
            }
            resolve(upload);
          },
        );
        stream.end(arquivo.buffer);
      });

      // URL absoluta (https://res.cloudinary.com/...): o front já sabe exibir.
      return res.status(201).json({ url: result.secure_url });
    } catch (erroUpload) {
      console.error('Erro no upload para o Cloudinary:', erroUpload);
      return res.status(502).json({ message: 'Não foi possível enviar a imagem para o armazenamento.' });
    }
  });
});

export default uploadRoute;
