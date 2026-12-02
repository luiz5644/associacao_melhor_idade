import { Router } from "express";
import { PatrocinadorPJControle } from "../controle/PatrocinadorPJ.controle";
import { authMiddleware } from "../middleware/auth.middleware";

const patrocinadorPJRoutes = Router();
const controle = new PatrocinadorPJControle();

patrocinadorPJRoutes.get("/", (req, res) => controle.listar(req, res));
patrocinadorPJRoutes.get("/:id", (req, res) => controle.buscarPorId(req, res));
patrocinadorPJRoutes.get("/patrocinador/:patrocinador_id", (req, res) => controle.buscarPorPatrocinador(req, res));
patrocinadorPJRoutes.post("/", authMiddleware, (req, res) => controle.salvar(req, res));
patrocinadorPJRoutes.put("/:id", authMiddleware, (req, res) => controle.atualizar(req, res));
patrocinadorPJRoutes.delete("/:id", authMiddleware, (req, res) => controle.deletar(req, res));

export default patrocinadorPJRoutes;
