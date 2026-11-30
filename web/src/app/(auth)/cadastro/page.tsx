'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { LadoInstitucional } from '@/components/LadoInstitucional';
import { useAuth } from '@/lib/auth';

export default function CadastroPage() {
  const { usuario, cadastrar } = useAuth();
  const router = useRouter();
  const [f, setF] = useState({ nome: '', email: '', ra: '', telefone: '', senha: '', perfil: 'ALUNO' as 'ALUNO' | 'ALUNO_MEDIO' });
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const muda = (campo: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [campo]: e.target.value });

  useEffect(() => {
    if (usuario) router.replace('/');
  }, [usuario, router]);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    setEnviando(true);
    try {
      await cadastrar({ ...f, telefone: f.telefone.replace(/\D/g, '') || undefined });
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
            <h2 className="h1">Criar conta de aluno</h2>
          </div>
          {erro && <div className="alert err">{erro}</div>}
          <div className="field">
            <label>Você é aluno</label>
            <div className="seg">
              <button type="button" className={f.perfil === 'ALUNO' ? 'on' : ''} onClick={() => setF({ ...f, perfil: 'ALUNO' })}>
                Ensino Superior
              </button>
              <button type="button" className={f.perfil === 'ALUNO_MEDIO' ? 'on' : ''} onClick={() => setF({ ...f, perfil: 'ALUNO_MEDIO' })}>
                Ensino Médio
              </button>
            </div>
          </div>
          <div className="field">
            <label htmlFor="nome">Nome completo</label>
            <input id="nome" className="input" value={f.nome} onChange={muda('nome')} required minLength={5} />
          </div>
          <div className="field">
            <label htmlFor="email">E-mail</label>
            <input id="email" className="input" type="email" value={f.email} onChange={muda('email')} required />
          </div>
          <div className="g2" style={{ gap: 12 }}>
            <div className="field">
              <label htmlFor="ra">RA</label>
              <input id="ra" className="input num" inputMode="numeric" value={f.ra} onChange={muda('ra')} required pattern="\d{5,12}" title="Só números" />
            </div>
            <div className="field">
              <label htmlFor="tel">WhatsApp (opcional)</label>
              <input id="tel" className="input num" inputMode="tel" placeholder="43999990000" value={f.telefone} onChange={muda('telefone')} />
            </div>
          </div>
          <div className="field">
            <label htmlFor="senha">Senha</label>
            <input id="senha" className="input" type="password" autoComplete="new-password" value={f.senha} onChange={muda('senha')} required minLength={8} />
            <span className="hint">Mínimo de 8 caracteres.</span>
          </div>
          <button className="btn primary lg block" disabled={enviando}>
            {enviando ? 'Criando…' : 'Criar conta'}
          </button>
          <p className="small muted" style={{ margin: 0 }}>
            Já tem conta?{' '}
            <Link href="/login" style={{ color: 'var(--accent)' }}>
              Entrar
            </Link>
          </p>
        </form>
      </section>
    </div>
  );
}
