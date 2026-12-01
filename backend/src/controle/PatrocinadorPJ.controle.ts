import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";
import { Request, Response } from "express";
import { PatrocinadorPJCreateDto, PatrocinadorPJUpdateDto } from "../dto/PatrocinadorPJ.dto";
import { PatrocinadorPJ } from "../modelo/PatrocinadorPJ";
import { PatrocinadorPJDao } from "../dao/PatrocinadorPJ.dao";
import { PatrocinadorPJServico } from "../servico/PatrocinadorPJ.servico";
import { logErro } from "../util/logger";

export class PatrocinadorPJControle {
    private patrocinadorPJServico = new PatrocinadorPJServico(new PatrocinadorPJDao());

    public async salvar(req: Request, res: Response) {
        const dto = plainToInstance(PatrocinadorPJCreateDto, req.body);
        const errors = await validate(dto);
        if (errors.length) return res.status(400).json({ message: "Dados do patrocinador PJ inválidos", errors });
        try {
            const patrocinadorPJ = PatrocinadorPJ.construir({
                id: undefined,
                patrocinador_id: Number(dto.patrocinador_id),
                cnpj: dto.cnpj.trim(),
                razao_social: dto.razao_social.trim(),
                endereco: dto.endereco || null,
                telefone: dto.telefone || null,
            });
            const id = await this.patrocinadorPJServico.salvar(patrocinadorPJ);
            return res.status(201).json({ message: "Patrocinador PJ cadastrado com sucesso", id });
        } catch (error) {
            logErro("Erro ao cadastrar patrocinador PJ", error);
            return res.status(500).json({ message: "Erro ao cadastrar patrocinador PJ" });
        }
    }

    public async buscarPorId(req: Request, res: Response) {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ message: "ID inválido" });
        try {
            const patrocinadorPJ = await this.patrocinadorPJServico.buscarPorId(id);
            if (!patrocinadorPJ) return res.status(404).json({ message: "Patrocinador PJ não encontrado" });
            return res.status(200).json(patrocinadorPJ);
        } catch (error) {
            logErro("Erro ao buscar patrocinador PJ", error);
            return res.status(500).json({ message: "Erro ao buscar patrocinador PJ" });
        }
    }

    public async buscarPorPatrocinador(req: Request, res: Response) {
        const patrocinador_id = Number(req.params.patrocinador_id);
        if (!Number.isInteger(patrocinador_id) || patrocinador_id <= 0) return res.status(400).json({ message: "ID do patrocinador inválido" });
        try {
            const patrocinadorPJ = await this.patrocinadorPJServico.buscarPorPatrocinadorId(patrocinador_id);
            if (!patrocinadorPJ) return res.status(404).json({ message: "Patrocinador PJ não encontrado para este patrocinador" });
            return res.status(200).json(patrocinadorPJ);
        } catch (error) {
            logErro("Erro ao buscar patrocinador PJ por patrocinador", error);
            return res.status(500).json({ message: "Erro ao buscar patrocinador PJ" });
        }
    }

    public async listar(_req: Request, res: Response) {
        try {
            return res.status(200).json(await this.patrocinadorPJServico.listar());
        } catch (error) {
            logErro("Erro ao listar patrocinadores PJ", error);
            return res.status(500).json({ message: "Erro ao listar patrocinadores PJ" });
        }
    }

    public async atualizar(req: Request, res: Response) {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ message: "ID inválido" });
        const dto = plainToInstance(PatrocinadorPJUpdateDto, req.body);
        const errors = await validate(dto);
        if (errors.length) return res.status(400).json({ message: "Dados do patrocinador PJ inválidos", errors });
        try {
            const atual = await this.patrocinadorPJServico.buscarPorId(id);
            if (!atual) return res.status(404).json({ message: "Patrocinador PJ não encontrado" });
            const patrocinadorPJ = PatrocinadorPJ.construir({
                id,
                patrocinador_id: atual.patrocinador_id,
                cnpj: dto.cnpj?.trim() ?? atual.cnpj,
                razao_social: dto.razao_social?.trim() ?? atual.razao_social,
                endereco: dto.endereco !== undefined ? dto.endereco : atual.endereco,
                telefone: dto.telefone !== undefined ? dto.telefone : atual.telefone,
            });
            await this.patrocinadorPJServico.atualizar(patrocinadorPJ);
            return res.status(200).json({ message: "Patrocinador PJ atualizado com sucesso" });
        } catch (error) {
            logErro("Erro ao atualizar patrocinador PJ", error);
            return res.status(500).json({ message: "Erro ao atualizar patrocinador PJ" });
        }
    }

    public async deletar(req: Request, res: Response) {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ message: "ID inválido" });
        try {
            const patrocinadorPJ = await this.patrocinadorPJServico.buscarPorId(id);
            if (!patrocinadorPJ) return res.status(404).json({ message: "Patrocinador PJ não encontrado" });
            await this.patrocinadorPJServico.deletar(id);
            return res.status(200).json({ message: "Patrocinador PJ removido com sucesso" });
        } catch (error) {
            logErro("Erro ao excluir patrocinador PJ", error);
            return res.status(500).json({ message: "Erro ao excluir patrocinador PJ" });
        }
    }
}
