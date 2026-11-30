import { Body, Controller, Get, Module, NotFoundException, Param, Patch } from '@nestjs/common';
import { Perfil } from '@prisma/client';
import { IsEnum, IsOptional, Matches, MaxLength, MinLength } from 'class-validator';
import { Perfis, UsuarioAtual, UsuarioLogado } from '../common/decorators';
import { PrismaService } from '../prisma/prisma.service';

const publico = { id: true, nome: true, email: true, ra: true, telefone: true, perfil: true, semPrioridadeAte: true, criadoEm: true };

class AtualizarPerfilDto {
  @IsEnum(Perfil, { message: 'Perfil inválido.' })
  perfil!: Perfil;
}

class AtualizarMeusDadosDto {
  @IsOptional()
  @MinLength(5)
  @MaxLength(120)
  nome?: string;

  @IsOptional()
  @Matches(/^\d{10,13}$/, { message: 'WhatsApp deve ter DDD e só números.' })
  telefone?: string;
}

@Controller('usuarios')
export class UsuariosController {
  constructor(private readonly prisma: PrismaService) {}

  /** Lista para o botão "Quem vai me ajudar". */
  @Get('monitores')
  monitores() {
    return this.prisma.usuario.findMany({ where: { perfil: 'MONITOR' }, select: { id: true, nome: true }, orderBy: { nome: 'asc' } });
  }

  @Get('professores')
  professores() {
    return this.prisma.usuario.findMany({ where: { perfil: 'PROFESSOR' }, select: { id: true, nome: true }, orderBy: { nome: 'asc' } });
  }

  @Patch('eu')
  atualizarMeusDados(@UsuarioAtual() u: UsuarioLogado, @Body() dto: AtualizarMeusDadosDto) {
    return this.prisma.usuario.update({ where: { id: u.id }, data: dto, select: publico });
  }

  @Perfis('ADMIN')
  @Get()
  listar() {
    return this.prisma.usuario.findMany({ select: publico, orderBy: [{ perfil: 'asc' }, { nome: 'asc' }] });
  }

  @Perfis('ADMIN')
  @Patch(':id/perfil')
  async alterarPerfil(@Param('id') id: string, @Body() dto: AtualizarPerfilDto) {
    const existe = await this.prisma.usuario.findUnique({ where: { id } });
    if (!existe) throw new NotFoundException('Usuário não encontrado.');
    return this.prisma.usuario.update({ where: { id }, data: { perfil: dto.perfil }, select: publico });
  }
}

@Module({ controllers: [UsuariosController] })
export class UsuariosModule {}
