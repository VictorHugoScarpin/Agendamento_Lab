'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, token } from './api';
import type { Usuario } from './types';

interface Sessao {
  usuario: Usuario | null;
  carregando: boolean;
  entrar: (login: string, senha: string) => Promise<void>;
  cadastrar: (dados: { nome: string; email: string; ra: string; senha: string; perfil: 'ALUNO' | 'ALUNO_MEDIO'; telefone?: string }) => Promise<void>;
  sair: () => void;
  recarregar: () => Promise<void>;
}

const Contexto = createContext<Sessao | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [carregando, setCarregando] = useState(true);

  const recarregar = useCallback(async () => {
    if (!token.ler()) {
      setUsuario(null);
      return;
    }
    try {
      setUsuario(await api.get<Usuario>('/auth/eu'));
    } catch {
      token.limpar();
      setUsuario(null);
    }
  }, []);

  useEffect(() => {
    recarregar().finally(() => setCarregando(false));
  }, [recarregar]);

  const entrar = async (login: string, senha: string) => {
    const r = await api.post<{ token: string; usuario: Usuario }>('/auth/login', { login, senha });
    token.salvar(r.token);
    setUsuario(r.usuario);
  };

  const cadastrar: Sessao['cadastrar'] = async (dados) => {
    const r = await api.post<{ token: string; usuario: Usuario }>('/auth/cadastro', dados);
    token.salvar(r.token);
    setUsuario(r.usuario);
  };

  const sair = () => {
    token.limpar();
    setUsuario(null);
  };

  return <Contexto.Provider value={{ usuario, carregando, entrar, cadastrar, sair, recarregar }}>{children}</Contexto.Provider>;
}

export function useAuth() {
  const ctx = useContext(Contexto);
  if (!ctx) throw new Error('useAuth precisa estar dentro de <AuthProvider>');
  return ctx;
}
