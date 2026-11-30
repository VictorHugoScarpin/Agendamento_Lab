import { Nivel, TipoUso } from '@prisma/client';
import { Equals, IsDateString, IsEnum, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class CriarReservaDto {
  @IsString()
  laboratorioId!: string;

  @IsDateString({}, { message: 'Início inválido.' })
  inicio!: string;

  @IsDateString({}, { message: 'Fim inválido.' })
  fim!: string;

  @IsEnum(Nivel)
  nivel!: Nivel;

  @IsEnum(TipoUso)
  tipoUso!: TipoUso;

  /** Grupo: quantas vagas (computadores). */
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(200)
  vagas?: number;

  /** Individual: computador escolhido no mapa. */
  @IsOptional()
  @IsString()
  computadorId?: string;

  /** Ensino Médio: professor responsável. */
  @IsOptional()
  @IsString()
  professorId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  observacoes?: string;

  @Equals(true, { message: 'É preciso aceitar o termo de responsabilidade.' })
  termoAceito!: boolean;
}

export class AprovarDto {
  /** Monitor responsável. Se vazio, fica o sugerido pela distribuição automática. */
  @IsOptional()
  @IsString()
  responsavelId?: string;
}

export class MotivoDto {
  @IsOptional()
  @IsString()
  @MaxLength(300)
  motivo?: string;
}
