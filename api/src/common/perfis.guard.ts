import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Perfil } from '@prisma/client';
import { PERFIS, UsuarioLogado } from './decorators';

@Injectable()
export class PerfisGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(ctx: ExecutionContext): boolean {
    const perfis = this.reflector.getAllAndOverride<Perfil[]>(PERFIS, [ctx.getHandler(), ctx.getClass()]);
    if (!perfis?.length) return true;

    const usuario: UsuarioLogado | undefined = ctx.switchToHttp().getRequest().usuario;
    if (usuario && perfis.includes(usuario.perfil)) return true;
    throw new ForbiddenException('Seu perfil não tem acesso a esta função.');
  }
}
