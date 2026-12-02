import { conexao } from "../util/conexao";

export class InformacoesDao {
  async get() {
    const [rows]: any = await conexao.query("SELECT * FROM brand_info WHERE id = 1 LIMIT 1");
    return rows[0] || null;
  }

  async update(data: Record<string, unknown>) {
    const fields = [
      "name", "subtitle", "email", "address", "phone", "whatsapp", "pixKey", "mission", "since",
      "neighborhood", "city", "state", "zipCode", "mapsUrl", "openingHours", "instagramUrl",
      "facebookUrl", "youtubeUrl", "cnpj", "pixKeyType", "pixBeneficiary", "donationMessage"
    ];
    const values = fields.map(field => data[field] ?? null);
    await conexao.query(
      `INSERT INTO brand_info (id, name, subtitle, email, address, phone, whatsapp, pixKey, mission, since,
        neighborhood, city, state, zipCode, mapsUrl, openingHours, instagramUrl, facebookUrl, youtubeUrl,
        cnpj, pixKeyType, pixBeneficiary, donationMessage)
       VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE name=VALUES(name), subtitle=VALUES(subtitle), email=VALUES(email),
       address=VALUES(address), phone=VALUES(phone), whatsapp=VALUES(whatsapp), pixKey=VALUES(pixKey),
       mission=VALUES(mission), since=VALUES(since), neighborhood=VALUES(neighborhood), city=VALUES(city),
       state=VALUES(state), zipCode=VALUES(zipCode), mapsUrl=VALUES(mapsUrl), openingHours=VALUES(openingHours),
       instagramUrl=VALUES(instagramUrl), facebookUrl=VALUES(facebookUrl), youtubeUrl=VALUES(youtubeUrl),
       cnpj=VALUES(cnpj), pixKeyType=VALUES(pixKeyType), pixBeneficiary=VALUES(pixBeneficiary),
       donationMessage=VALUES(donationMessage)`,
      values
    );
    return this.get();
  }
}
