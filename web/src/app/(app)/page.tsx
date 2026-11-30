'use client';

import Link from 'next/link';
import { Icon } from '@/components/Icon';
import { LabAoVivo } from '@/components/LabAoVivo';
import { StatusBadge } from '@/components/StatusBadge';
import { useAuth } from '@/lib/auth';
import { dataCurta, hora, primeiroNome } from '@/lib/format';
import type { Laboratorio, Reserva } from '@/lib/types';
import { useDados } from '@/lib/useDados';

export default function InicioPage() {
  const { usuario } = useAuth();
  const { dados: labs } = useDados<Laboratorio[]>('/laboratorios');
  const { dados: minhas } = useDados<Reserva[]>('/reservas/minhas');
  const { dados: pendentes } = useDados<Reserva[]>(usuario?.perfil === 'ADMIN' || usuario?.perfil === 'MONITOR' ? '/reservas/pendentes' : null);
  if (!usuario) return null;

  const agora = new Date();
  const proximas = (minhas ?? [])
    .filter((r) => (r.status === 'CONFIRMADA' || r.status === 'PENDENTE') && new Date(r.fim) > agora)
    .sort((a, b) => +new Date(a.inicio) - +new Date(b.inicio))
    .slice(0, 5);
  const avisos = (minhas ?? []).filter((r) => r.status === 'REALOCADA' && new Date(r.inicio) > agora);
  const semPrioridade = usuario.semPrioridadeAte && new Date(usuario.semPrioridadeAte) > agora;
  const totalLivres = labs?.reduce((s, l) => s + Math.max(0, l.agora.capacidade - l.agora.vagasEmUso), 0) ?? 0;
  const totalPcs = labs?.reduce((s, l) => s + l.agora.capacidade, 0) ?? 0;

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="h1">Olá, {primeiroNome(usuario.nome)}</h1>
          <p className="muted" style={{ margin: '6px 0 0' }}>
            Agora há <b className="num">{totalLivres}</b> de {totalPcs} computadores livres nos laboratórios.
          </p>
        </div>
        <Link href="/reservar" className="btn primary lg">
          <Icon nome="reservar" /> Nova reserva
        </Link>
      </div>

      <div className="stack">
        {semPrioridade && (
          <div className="alert warn">
            Você teve uma falta recente e está sem prioridade até {dataCurta(usuario.semPrioridadeAte!)}. Suas reservas continuam valendo
            normalmente.
          </div>
        )}
        {avisos.map((r) => (
          <div key={r.id} className="alert err">
            Sua reserva de {dataCurta(r.inicio)} às {hora(r.inicio)} no {r.laboratorio.nome} foi realocada para um pedido com prioridade.{' '}
            <Link href="/reservar" style={{ textDecoration: 'underline' }}>
              Reservar outro horário
            </Link>
          </div>
        ))}
        {pendentes && pendentes.length > 0 && (
          <div className="alert info row between">
            <span>
              <b className="num" style={{ color: 'var(--warn)' }}>
                {pendentes.length}
              </b>{' '}
              {usuario.perfil === 'MONITOR' ? 'pedido(s) esperando a sua aprovação.' : 'pedido(s) aguardando a aprovação dos técnicos.'}
            </span>
            <Link href={usuario.perfil === 'MONITOR' ? '/monitor' : '/coordenacao'} className="btn sm">
              Abrir painel <Icon nome="seta" tamanho={14} />
            </Link>
          </div>
        )}

        <div className="g2">
          {labs?.map((lab) => (
            <LabAoVivo
              key={lab.id}
              lab={lab}
              acoes={
                <div className="row">
                  <Link href={`/reservar?lab=${lab.id}`} className="btn sm primary">
                    Reservar aqui
                  </Link>
                  <Link href={`/laboratorios?lab=${lab.id}`} className="btn sm ghost">
                    Ver agenda do dia
                  </Link>
                </div>
              }
            />
          ))}
          {!labs && <div className="panel loading">carregando laboratórios…</div>}
        </div>

        <div className="panel">
          <div className="panel-h">
            <span className="eyebrow">Suas próximas reservas</span>
            <Link href="/minhas-reservas" className="btn ghost sm" style={{ marginLeft: 'auto' }}>
              Ver todas <Icon nome="seta" tamanho={14} />
            </Link>
          </div>
          {proximas.length === 0 ? (
            <div className="empty">
              Você não tem nenhuma reserva marcada.{' '}
              <Link href="/reservar" style={{ color: 'var(--accent)' }}>
                Agendar um horário
              </Link>
            </div>
          ) : (
            proximas.map((r) => (
              <div key={r.id} className="list-item">
                <div className="when">
                  <b>{hora(r.inicio)}</b>
                  <span>{dataCurta(r.inicio)}</span>
                </div>
                <div className="grow">
                  <div>{r.laboratorio.nome}</div>
                  <div className="small dim">
                    {hora(r.inicio)}–{hora(r.fim)} ·{' '}
                    {r.tipoUso === 'INDIVIDUAL' ? `PC ${String(r.computador?.numero).padStart(2, '0')}` : `${r.vagas} vagas`}
                    {r.monitor && r.status === 'CONFIRMADA' ? ` · técnico ${primeiroNome(r.monitor.nome)}` : ''}
                    {r.nivel === 'MEDIO' ? ' · Ensino Médio' : ''}
                  </div>
                </div>
                <StatusBadge status={r.status} />
              </div>
            ))
          )}
        </div>
      </div>
    </>
  );
}
