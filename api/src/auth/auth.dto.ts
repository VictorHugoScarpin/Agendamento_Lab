import { IsEmail, IsIn, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class RegistrarDto {
  @IsString()
  @MinLength(5, { message: 'Informe o nome completo.' })
  @MaxLength(120)
  nome!: string;

  @IsEmail({}, { message: 'E-mail inválido.' })
  email!: string;

  @Matches(/^\d{5,12}$/, { message: 'O RA deve ter só números (5 a 12 dígitos).' })
  ra!: string;

  @IsString()
  @MinLength(8, { message: 'A senha precisa ter pelo menos 8 caracteres.' })
  senha!: string;

  /** Alunos se cadastram sozinhos; professores e monitores são promovidos pela coordenação. */
  @IsOptional()
  @IsIn(['ALUNO', 'ALUNO_MEDIO'], { message: 'Perfil inválido.' })
  perfil?: 'ALUNO' | 'ALUNO_MEDIO';

  @IsOptional()
  @Matches(/^\d{10,13}$/, { message: 'WhatsApp deve ter DDD e só números.' })
  telefone?: string;
}

export class LoginDto {
  /** E-mail ou RA. */
  @IsString()
  @MinLength(3)
  login!: string;

  @IsString()
  senha!: string;
}
