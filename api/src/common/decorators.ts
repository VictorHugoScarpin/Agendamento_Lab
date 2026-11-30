import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';
import { Perfil, Usuario } from '@prisma/client';

export type UsuarioLogado = Omit<Usuario, 'senhaHash'>;

export const PUBLICO = 'publico';
export const PERFIS = 'perfis';

/** Rota acessível sem login. */
export const Public = () => SetMetadata(PUBLICO, true);

/** Restringe a rota a alguns perfis. */
export const Perfis = (...perfis: Perfil[]) => SetMetadata(PERFIS, perfis);

/** Injeta o usuário logado no parâmetro do controller. */
export const UsuarioAtual = createParamDecorator((_: unknown, ctx: ExecutionContext): UsuarioLogado => {
  return ctx.switchToHttp().getRequest().usuario;
});
