import { IsNotEmpty, IsNumber, IsOptional, IsString, MaxLength } from "class-validator";
import { Type } from "class-transformer";

export class PatrocinadorPJCreateDto {
    @IsString()
    @IsNotEmpty()
    @MaxLength(20)
    cnpj!: string;

    @IsString()
    @IsNotEmpty()
    @MaxLength(200)
    razao_social!: string;

    @IsNumber()
    @Type(() => Number)
    patrocinador_id!: number;

    @IsOptional()
    @IsString()
    @MaxLength(255)
    endereco?: string | null;

    @IsOptional()
    @IsString()
    @MaxLength(30)
    telefone?: string | null;
}

export class PatrocinadorPJUpdateDto {
    @IsOptional()
    @IsString()
    @IsNotEmpty()
    @MaxLength(20)
    cnpj?: string;

    @IsOptional()
    @IsString()
    @IsNotEmpty()
    @MaxLength(200)
    razao_social?: string;

    @IsOptional()
    @IsString()
    @MaxLength(255)
    endereco?: string | null;

    @IsOptional()
    @IsString()
    @MaxLength(30)
    telefone?: string | null;
}
