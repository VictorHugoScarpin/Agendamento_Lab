'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { LadoInstitucional } from '@/components/LadoInstitucional';
import { INSTITUICAO } from '@/content/instituicao';
import { useAuth } from '@/lib/auth';

export default function LoginPage() {
  const { usuario, entrar } = useAuth();
  const router = useRouter();
  const [login, setLogin] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    if (usuario) router.replace('/');
  }, [usuario, router]);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    setEnviando(true);
    try {
      await entrar(login, senha);
      router.replace('/');
    } catch (err) {
      setErro((err as Error).message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="auth">
      <LadoInstitucional />
      <section className="auth-main">
        <form className="auth-card stack" onSubmit={enviar}>
          <div>
            <h2 className="h1">Entrar no SGL</h2>
            <p className="muted small" style={{ marginTop: 6 }}>
              Use seu e-mail institucional ou RA.
            </p>
          </div>
          {erro && <div className="alert err">{erro}</div>}
          <div className="field">
            <label htmlFor="login">E-mail ou RA</label>
            <input id="login" className="input" autoComplete="username" value={login} onChange={(e) => setLogin(e.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="senha">Senha</label>
            <input id="senha" className="input" type="password" autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} required />
          </div>
          <button className="btn primary lg block" disabled={enviando}>
            {enviando ? 'Entrando…' : 'Entrar'}
          </button>
          <div className="divider" />
          <p className="small muted" style={{ margin: 0 }}>
            Primeiro acesso?{' '}
            <Link href="/cadastro" style={{ color: 'var(--accent)' }}>
              Criar conta de aluno
            </Link>
          </p>
          <p className="small dim" style={{ margin: 0 }}>
            Professores e monitores recebem acesso da coordenação ({INSTITUICAO.contatoCoordenacao}).
          </p>
        </form>
      </section>
    </div>
  );
}
