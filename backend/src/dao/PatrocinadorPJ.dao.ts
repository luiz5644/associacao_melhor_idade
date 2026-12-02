import { conexao } from "../util/conexao";
import { PatrocinadorPJ } from "../modelo/PatrocinadorPJ";

export class PatrocinadorPJDao {
    public async salvar(patrocinadorPJ: PatrocinadorPJ): Promise<number> {
        const [result]: any = await conexao.query(
            "INSERT INTO patrocinadores_pj (patrocinador_id, cnpj, razao_social, endereco, telefone) VALUES (?, ?, ?, ?, ?)",
            [patrocinadorPJ.patrocinador_id, patrocinadorPJ.cnpj, patrocinadorPJ.razao_social, patrocinadorPJ.endereco, patrocinadorPJ.telefone]
        );
        return result.insertId;
    }

    public async buscarPorId(id: number): Promise<PatrocinadorPJ | null> {
        const [rows]: any = await conexao.query("SELECT * FROM patrocinadores_pj WHERE id = ?", [id]);
        return rows.length ? this.fromRow(rows[0]) : null;
    }

    public async buscarPorPatrocinadorId(patrocinador_id: number): Promise<PatrocinadorPJ | null> {
        const [rows]: any = await conexao.query("SELECT * FROM patrocinadores_pj WHERE patrocinador_id = ?", [patrocinador_id]);
        return rows.length ? this.fromRow(rows[0]) : null;
    }

    public async listar(): Promise<PatrocinadorPJ[]> {
        const [rows]: any = await conexao.query("SELECT * FROM patrocinadores_pj ORDER BY id DESC");
        return rows.map((row: any) => this.fromRow(row));
    }

    public async atualizar(patrocinadorPJ: PatrocinadorPJ): Promise<void> {
        const [result]: any = await conexao.query(
            "UPDATE patrocinadores_pj SET cnpj = ?, razao_social = ?, endereco = ?, telefone = ? WHERE id = ?",
            [patrocinadorPJ.cnpj, patrocinadorPJ.razao_social, patrocinadorPJ.endereco, patrocinadorPJ.telefone, patrocinadorPJ.id]
        );
        if (result.affectedRows === 0) throw new Error("Patrocinador PJ não encontrado");
    }

    public async deletar(id: number): Promise<void> {
        const [result]: any = await conexao.query("DELETE FROM patrocinadores_pj WHERE id = ?", [id]);
        if (result.affectedRows === 0) throw new Error("Patrocinador PJ não encontrado");
    }

    private fromRow(row: any): PatrocinadorPJ {
        return PatrocinadorPJ.reconstruir(row);
    }
}
