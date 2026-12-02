export type PropsInformacoes = {
    id?: number;
    name: string;
    subtitle: string | null;
    email: string | null;
    address: string | null;
    phone: string | null;
    whatsapp: string | null;
    pixKey: string | null;
    mission: string | null;
    since: number | null;
    neighborhood: string | null;
    city: string | null;
    state: string | null;
    zipCode: string | null;
    mapsUrl: string | null;
    openingHours: string | null;
    instagramUrl: string | null;
    facebookUrl: string | null;
    youtubeUrl: string | null;
    cnpj: string | null;
    pixKeyType: string | null;
    pixBeneficiary: string | null;
    donationMessage: string | null;
};

export class Informacoes {
    private constructor(private props: PropsInformacoes) {}

    public static construir(props: PropsInformacoes): Informacoes {
        if (!props.name?.trim()) throw new Error("Nome da marca é obrigatório");
        return new Informacoes({
            ...props,
            name: props.name.trim(),
        });
    }

    public static reconstruir(props: PropsInformacoes): Informacoes {
        return new Informacoes(props);
    }

    public get id() { return this.props.id; }
    public get name() { return this.props.name; }
    public get subtitle() { return this.props.subtitle; }
    public get email() { return this.props.email; }
    public get address() { return this.props.address; }
    public get phone() { return this.props.phone; }
    public get whatsapp() { return this.props.whatsapp; }
    public get pixKey() { return this.props.pixKey; }
    public get mission() { return this.props.mission; }
    public get since() { return this.props.since; }
    public get neighborhood() { return this.props.neighborhood; }
    public get city() { return this.props.city; }
    public get state() { return this.props.state; }
    public get zipCode() { return this.props.zipCode; }
    public get mapsUrl() { return this.props.mapsUrl; }
    public get openingHours() { return this.props.openingHours; }
    public get instagramUrl() { return this.props.instagramUrl; }
    public get facebookUrl() { return this.props.facebookUrl; }
    public get youtubeUrl() { return this.props.youtubeUrl; }
    public get cnpj() { return this.props.cnpj; }
    public get pixKeyType() { return this.props.pixKeyType; }
    public get pixBeneficiary() { return this.props.pixBeneficiary; }
    public get donationMessage() { return this.props.donationMessage; }

    public toJSON(): PropsInformacoes {
        return {
            id: this.id,
            name: this.name,
            subtitle: this.subtitle,
            email: this.email,
            address: this.address,
            phone: this.phone,
            whatsapp: this.whatsapp,
            pixKey: this.pixKey,
            mission: this.mission,
            since: this.since,
            neighborhood: this.neighborhood,
            city: this.city,
            state: this.state,
            zipCode: this.zipCode,
            mapsUrl: this.mapsUrl,
            openingHours: this.openingHours,
            instagramUrl: this.instagramUrl,
            facebookUrl: this.facebookUrl,
            youtubeUrl: this.youtubeUrl,
            cnpj: this.cnpj,
            pixKeyType: this.pixKeyType,
            pixBeneficiary: this.pixBeneficiary,
            donationMessage: this.donationMessage,
        };
    }
}
