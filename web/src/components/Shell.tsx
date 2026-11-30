'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { INSTITUICAO } from '@/content/instituicao';
import { useAuth } from '@/lib/auth';
import { ROTULO_PERFIL } from '@/lib/format';
import type { Perfil } from '@/lib/types';
import { useImagemExiste } from './Foto';
import { Icon, type NomeIcone } from './Icon';

const ITENS: { href: string; rotulo: string; icone: NomeIcone; perfis?: Perfil[] }[] = [
  { href: '/', rotulo: 'Início', icone: 'inicio' },
  { href: '/reservar', rotulo: 'Nova reserva', icone: 'reservar' },
  { href: '/minhas-reservas', rotulo: 'Minhas reservas', icone: 'reservas' },
  { href: '/laboratorios', rotulo: 'Laboratórios', icone: 'labs' },
  { href: '/regras', rotulo: 'Regras de uso', icone: 'regras' },
];

const GESTAO: typeof ITENS = [
  { href: '/monitor', rotulo: 'Painel do técnico', icone: 'monitor', perfis: ['MONITOR', 'ADMIN'] },
  { href: '/coordenacao', rotulo: 'Coordenação', icone: 'painel', perfis: ['ADMIN'] },
];

/** Marca da instituição: logo oficial em branco, ou a sigla enquanto o arquivo não existir. */
export function Marca({ grande }: { grande?: boolean }) {
  const temLogo = useImagemExiste(INSTITUICAO.logo);
  if (temLogo) {
    return (
      <div className="marca">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={INSTITUICAO.logo} alt={INSTITUICAO.nome} className="logo" style={{ height: grande ? 76 : 62 }} />
        <span>Laboratórios de Informática e de Redes</span>
      </div>
    );
  }
  return (
    <div className="brand-mark">
      <div className="selo">{INSTITUICAO.sigla}</div>
      <div>
        <b>Laboratórios</b>
        <span>{INSTITUICAO.nome}</span>
      </div>
    </div>
  );
}

function Data() {
  const [agora, setAgora] = useState<Date | null>(null);
  useEffect(() => {
    setAgora(new Date());
    const t = setInterval(() => setAgora(new Date()), 30_000);
    return () => clearInterval(t);
  }, []);
  if (!agora) return null;
  const dia = agora.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  return (
    <span className="clock">
      {dia.charAt(0).toUpperCase() + dia.slice(1)}, {agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
    </span>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  const { usuario, carregando, sair } = useAuth();
  const caminho = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!carregando && !usuario) router.replace('/login');
  }, [carregando, usuario, router]);

  if (carregando || !usuario) return <div className="loading">Carregando…</div>;

  const ativo = (href: string) => (href === '/' ? caminho === '/' : caminho.startsWith(href));
  const gestao = GESTAO.filter((i) => !i.perfis || i.perfis.includes(usuario.perfil));
  const atual = [...ITENS, ...GESTAO].find((i) => ativo(i.href));
  const iniciais = usuario.nome
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  const link = (i: (typeof ITENS)[number]) => (
    <Link key={i.href} href={i.href} className={ativo(i.href) ? 'ativo' : ''}>
      <Icon nome={i.icone} />
      {i.rotulo}
    </Link>
  );

  return (
    <div className="shell">
      <aside className="side">
        <div className="brand">
          <Marca />
        </div>
        <nav className="nav">
          {ITENS.map(link)}
          {gestao.length > 0 && <div className="nav-sec">Gestão</div>}
          {gestao.map(link)}
        </nav>
        <div className="side-foot">
          <div className="side-user">
            <div className="avatar">{iniciais}</div>
            <div className="grow">
              <div className="nome">{usuario.nome}</div>
              <div className="perfil">
                {ROTULO_PERFIL[usuario.perfil]}
                {usuario.ra ? ` · RA ${usuario.ra}` : ''}
              </div>
            </div>
            <button
              className="btn ghost sm"
              title="Sair"
              aria-label="Sair"
              onClick={() => {
                sair();
                router.replace('/login');
              }}
            >
              <Icon nome="sair" tamanho={16} />
            </button>
          </div>
        </div>
      </aside>
      <div className="main">
        <header className="top">
          <div className="crumb">
            <b>{atual?.rotulo ?? 'Início'}</b>
          </div>
          <div className="top-right">
            <Data />
          </div>
        </header>
        <main className="page">{children}</main>
      </div>
    </div>
  );
}
