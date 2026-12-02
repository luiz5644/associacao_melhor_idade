import { PatrocinadorPJDao } from "../dao/PatrocinadorPJ.dao";
import { PatrocinadorPJ } from "../modelo/PatrocinadorPJ";

export class PatrocinadorPJServico {
    constructor(readonly patrocinadorPJDao: PatrocinadorPJDao) {}

    public salvar(patrocinadorPJ: PatrocinadorPJ) { return this.patrocinadorPJDao.salvar(patrocinadorPJ); }
    public buscarPorId(id: number) { return this.patrocinadorPJDao.buscarPorId(id); }
    public buscarPorPatrocinadorId(patrocinador_id: number) { return this.patrocinadorPJDao.buscarPorPatrocinadorId(patrocinador_id); }
    public listar() { return this.patrocinadorPJDao.listar(); }
    public atualizar(patrocinadorPJ: PatrocinadorPJ) { return this.patrocinadorPJDao.atualizar(patrocinadorPJ); }
    public deletar(id: number) { return this.patrocinadorPJDao.deletar(id); }
}
