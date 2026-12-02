import { IsEmail, IsInt, IsOptional, IsString, MaxLength, ValidateIf } from "class-validator";
import { Type } from "class-transformer";

export class InformacoesUpdateDto {
  @ValidateIf((_object, value) => value !== undefined && value !== "")
  @IsEmail() email?: string;
  @IsOptional() @IsString() @MaxLength(30) phone?: string;
  @IsOptional() @IsString() @MaxLength(30) whatsapp?: string;
  @IsOptional() @IsString() @MaxLength(255) address?: string;
  @IsOptional() @IsString() @MaxLength(120) neighborhood?: string;
  @IsOptional() @IsString() @MaxLength(120) city?: string;
  @IsOptional() @IsString() @MaxLength(2) state?: string;
  @IsOptional() @IsString() @MaxLength(10) zipCode?: string;
  @IsOptional() @IsString() @MaxLength(500) mapsUrl?: string;
  @IsOptional() @IsString() @MaxLength(255) openingHours?: string;
  @IsOptional() @IsString() @MaxLength(255) instagramUrl?: string;
  @IsOptional() @IsString() @MaxLength(255) facebookUrl?: string;
  @IsOptional() @IsString() @MaxLength(255) youtubeUrl?: string;
  @IsOptional() @IsString() @MaxLength(255) pixKey?: string;
  @IsOptional() @IsString() @MaxLength(150) name?: string;
  @IsOptional() @IsString() @MaxLength(255) subtitle?: string;
  @IsOptional() @IsString() @MaxLength(18) cnpj?: string;
  @IsOptional() @IsString() @MaxLength(20) pixKeyType?: string;
  @IsOptional() @IsString() @MaxLength(150) pixBeneficiary?: string;
  @IsOptional() @IsString() @MaxLength(300) donationMessage?: string;
  @IsOptional() @IsString() mission?: string;
  @IsOptional() @Type(() => Number) @IsInt() since?: number;
}
