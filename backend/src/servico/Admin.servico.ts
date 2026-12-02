import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import { AdminDao } from "../dao/Admin.dao";
import { Admin } from "../modelo/Admin";
import { randomBytes, createHash } from "node:crypto";
import nodemailer from "nodemailer";

export class adminServico {
      private readonly transporter = nodemailer.createTransport({
            host:process.env.SMTP_HOST,
            port: Number(process.env.SMTP_PORT||587),
            secure: process.env.SMTP_SECURE ==="true",
              auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
    },
            connectionTimeout: 15000,
            greetingTimeout: 15000,
            socketTimeout: 20000,
        })
    constructor(
        private readonly adminDao: AdminDao,
      
    ) {}

    private get remetenteEmail(): string {
        return process.env.EMAIL_FROM || process.env.SMTP_USER || "";
    }

    private async enviarEmail(payload: { to: string; subject: string; text: string; html: string }) {
        // No Render Free as portas SMTP são bloqueadas; se houver BREVO_API_KEY,
        // envia por HTTPS (API do Brevo). Caso contrário, mantém o SMTP.
        if (process.env.BREVO_API_KEY) {
            await this.enviarViaBrevo(payload);
            return;
        }

        await this.transporter.sendMail({
            from: this.remetenteEmail,
            to: payload.to,
            subject: payload.subject,
            text: payload.text,
            html: payload.html,
        });
    }

    private async enviarViaBrevo(payload: { to: string; subject: string; text: string; html: string }) {
        const remetente = this.remetenteEmail;
        if (!remetente) {
            throw new Error("EMAIL_FROM/SMTP_USER não configurado");
        }

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 20000);

        try {
            const resposta = await fetch("https://api.brevo.com/v3/smtp/email", {
                method: "POST",
                headers: {
                    "api-key": process.env.BREVO_API_KEY as string,
                    "Content-Type": "application/json",
                    "Accept": "application/json",
                },
                body: JSON.stringify({
                    sender: {
                        name: process.env.EMAIL_FROM_NAME || "Associação Qualidade de Vida",
                        email: remetente,
                    },
                    to: [{ email: payload.to }],
                    subject: payload.subject,
                    textContent: payload.text,
                    htmlContent: payload.html,
                }),
                signal: controller.signal,
            });

            if (!resposta.ok) {
                const corpo = await resposta.text().catch(() => "");
                throw new Error(`Brevo API ${resposta.status}: ${corpo}`);
            }
        } catch (erro: any) {
            if (erro?.name === "AbortError") {
                throw new Error("Tempo esgotado ao enviar e-mail pelo Brevo");
            }
            throw erro;
        } finally {
            clearTimeout(timeoutId);
        }
    }

    public async salvar(admin: Admin) {
        return await this.adminDao.salvar(admin);
    }

    public async buscarporId(id: number) {
        return await this.adminDao.buscarPorId(id);
    }

    public async listar() {
        return await this.adminDao.listar();
    }

    public async atualizar(admin: Admin) {
        return await this.adminDao.atualizar(admin);
    }

    public async deletar(id: number) {
        return await this.adminDao.deletar(id);
    }

    public async login(identificador: string, senha: string) {
        const admin = await this.adminDao.login(identificador);

        if (!admin || !admin.senha) {
            throw new Error("Login ou senha inválida");
        }

        const senhaValida = await bcrypt.compare(
            senha,
            admin.senha
        );

        if (!senhaValida) {
            throw new Error("Login ou senha inválida");
        }

        const secret = process.env.JWT_SECRET;
        if (!secret) {
            throw new Error("JWT_SECRET não está configurado");
        }

        const token = jwt.sign(
            {
                id: admin.id,
                username: admin.username
            },
            secret,
            {
                expiresIn: "1d"
            }
        );

        return token;
    }
    public async solicitarRecuperacaoSenha(email: string) {
    const resposta =
        "Se o email estiver cadastrado você receberá as instruções";

    const admin = await this.adminDao.buscarPorEmail(email);

    // Não revela se o email existe no banco
    if (!admin) {
        return resposta;
    }

    // Gera um token aleatório e seguro
    const token = randomBytes(32).toString("hex");

    // Armazena somente o hash do token no banco
    const token_hash = createHash("sha256")
        .update(token)
        .digest("hex");

    // Define a validade do token para 15 minutos
    const data_expiracao = new Date(
        Date.now() + 15 * 60 * 1000
    );

    await this.adminDao.salvarTokenRecuperacao(
        admin.id!,
        token_hash,
        data_expiracao
    );

    // Monta o link que será enviado por email
    const frontendUrl = (process.env.FRONTEND_PUBLIC_URL || process.env.FRONTEND_URL || "")
        .split(",")[0]
        ?.trim()
        .replace(/\/+$/, "") ?? "";

    if (!frontendUrl) {
        throw new Error("FRONTEND_PUBLIC_URL/FRONTEND_URL não configurada");
    }

    const link = `${frontendUrl}/?redefinir-senha=${encodeURIComponent(token)}`;

    // Envia o email de recuperação
    await this.enviarEmail({
        to: email,
        subject: "Recuperação de senha - Associação Qualidade de Vida",
        text: `Você solicitou a recuperação de sua senha.

Acesse o link abaixo para cadastrar uma nova senha:

${link}

Este link expira em 15 minutos. Se você não solicitou a recuperação, ignore este email.`,
        html: `
            <h2>Recuperação de senha</h2>
            <p>Você solicitou a recuperação de sua senha de administrador.</p>
            <p>Clique no botão abaixo para cadastrar uma nova senha:</p>
            <p>
                <a href="${link}"
                   style="display:inline-block;padding:12px 20px;
                   background-color:#2563eb;color:#ffffff;
                   text-decoration:none;border-radius:6px;">
                    Redefinir minha senha
                </a>
            </p>
            <p>O link expira em 15 minutos.</p>
            <p>Se você não solicitou a recuperação, ignore este email.</p>
        `
    });

    return resposta;
}

    public async redefinirSenha(token:string, novaSenha: string){
        if(!novaSenha || novaSenha.length<6){
            throw new Error("A senha precisa ter no mínimo 6 caracteres")
        }
        const tokenHash = createHash("sha256")
        .update(token)
        .digest("hex")

        const registro = await this.adminDao.buscarTokenRecuperacao(tokenHash)
        if(!registro){
            throw new Error("O link de recuperação expirou ou já foi utilizado. Solicite uma nova recuperação.")
        }
        const admin = await this.adminDao.buscarPorId(registro.usuario_id)
        if(!admin){
            throw new Error("Conta não encontrada para este link de recuperação.")
        }

        const senhaHash = await bcrypt.hash(novaSenha,10)

        await this.adminDao.atualizarSenha(admin.id!,senhaHash)

        await this.adminDao.marcarTokenComoUtilizado(registro.id);
            return "Senha redefinida com sucesso";



    }
    public async testarEmail() {
    if (process.env.BREVO_API_KEY) {
        const resposta = await fetch("https://api.brevo.com/v3/account", {
            headers: {
                "api-key": process.env.BREVO_API_KEY,
                "Accept": "application/json",
            },
        });

        if (!resposta.ok) {
            const corpo = await resposta.text().catch(() => "");
            throw new Error(`Brevo API ${resposta.status}: ${corpo}`);
        }

        return "Conexão com a API do Brevo estabelecida com sucesso";
    }

    await this.transporter.verify();
    return "Conexão SMTP estabelecida com sucesso";
}
}