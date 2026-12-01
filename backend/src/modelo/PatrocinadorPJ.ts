export type PropsPatrocinadorPJ = {
    id?: number;
    patrocinador_id: number;
    cnpj: string;
    razao_social: string;
    endereco: string | null;
    telefone: string | null;
};

export class PatrocinadorPJ {
    private constructor(private props: PropsPatrocinadorPJ) {}

    public static construir(props: PropsPatrocinadorPJ): PatrocinadorPJ {
        if (!props.cnpj?.trim()) throw new Error("CNPJ é obrigatório");
        if (!props.razao_social?.trim()) throw new Error("Razão social é obrigatória");
        if (!props.patrocinador_id || props.patrocinador_id <= 0) throw new Error("Patrocinador inválido");
        return new PatrocinadorPJ({
            ...props,
            cnpj: props.cnpj.trim(),
            razao_social: props.razao_social.trim(),
        });
    }

    public static reconstruir(props: PropsPatrocinadorPJ): PatrocinadorPJ {
        return new PatrocinadorPJ(props);
    }

    public get id() { return this.props.id; }
    public get patrocinador_id() { return this.props.patrocinador_id; }
    public get cnpj() { return this.props.cnpj; }
    public get razao_social() { return this.props.razao_social; }
    public get endereco() { return this.props.endereco; }
    public get telefone() { return this.props.telefone; }

    public toJSON(): PropsPatrocinadorPJ {
        return {
            id: this.id,
            patrocinador_id: this.patrocinador_id,
            cnpj: this.cnpj,
            razao_social: this.razao_social,
            endereco: this.endereco,
            telefone: this.telefone,
        };
    }
}
