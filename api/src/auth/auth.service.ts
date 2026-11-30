import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Usuario } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { LoginDto, RegistrarDto } from './auth.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async registrar(dto: RegistrarDto) {
    const email = dto.email.trim().toLowerCase();
    const existente = await this.prisma.usuario.findFirst({ where: { OR: [{ email }, { ra: dto.ra }] } });
    if (existente) {
      throw new ConflictException(existente.email === email ? 'Este e-mail já está cadastrado.' : 'Este RA já está cadastrado.');
    }

    const usuario = await this.prisma.usuario.create({
      data: {
        nome: dto.nome.trim(),
        email,
        ra: dto.ra,
        telefone: dto.telefone,
        perfil: dto.perfil ?? 'ALUNO',
        senhaHash: await bcrypt.hash(dto.senha, 10),
      },
    });
    return this.sessao(usuario);
  }

  async login(dto: LoginDto) {
    const login = dto.login.trim().toLowerCase();
    const usuario = await this.prisma.usuario.findFirst({ where: { OR: [{ email: login }, { ra: login }] } });
    if (!usuario || !(await bcrypt.compare(dto.senha, usuario.senhaHash))) {
      throw new UnauthorizedException('E-mail/RA ou senha incorretos.');
    }
    return this.sessao(usuario);
  }

  private async sessao(usuario: Usuario) {
    const token = await this.jwt.signAsync({ sub: usuario.id, perfil: usuario.perfil });
    const { senhaHash: _, ...semSenha } = usuario;
    return { token, usuario: semSenha };
  }
}
