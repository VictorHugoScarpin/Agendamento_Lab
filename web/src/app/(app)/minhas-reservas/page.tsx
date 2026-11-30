'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Icon } from '@/components/Icon';
import { StatusBadge } from '@/components/StatusBadge';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { dataCurta, hora, primeiroNome } from '@/lib/format';
import type { Reserva } from '@/lib/types';
import { useDados } from '@/lib/useDados';

const DUAS_HORAS = 2 * 3_600_000;

export default function MinhasReservasPage() {
  const { usuario } = useAuth();
  const { dados, carregando, erro, recarregar } = useDados<Reserva[]>('/reservas/minhas');
  const [aba, setAba] = useState<'proximas' | 'historico'>('proximas');
  const [msg, setMsg] = useState<{ tipo: 'ok' | 'err'; texto: string } | null>(null);
  const [cancelando, setCancelando] = useState<string | null>(null);

  const agora = Date.now();
  const proximas = (dados ?? []).filter((r) => new Date(r.fim).getTime() > agora && ['PENDENTE', 'CONFIRMADA'].includes(r.status)).reverse();
  const historico = (dados ?? []).filter((r) => !proximas.includes(r));
  const lista = aba === 'proximas' ? proximas : historico;

  async function cancelar(r: Reserva) {
    if (!confirm(`Cancelar a reserva de ${dataCurta(r.inicio)} às ${hora(r.inicio)}?`)) return;
    setCancelando(r.id);
    setMsg(null);
    try {
      await api.patch(`/reservas/${r.id}/cancelar`);
      setMsg({ tipo: 'ok', texto: 'Reserva cancelada.' });
      recarregar();
    } catch (e) {
      setMsg({ tipo: 'err', texto: (e as Error).message });
    } finally {
      setCancelando(null);
    }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="h1">Minhas reservas</h1>
        </div>
        <Link href="/reservar" className="btn primary">
          <Icon nome="reservar" /> Nova reserva
        </Link>
      </div>

      {msg && (
        <div className={`alert ${msg.tipo}`} style={{ marginBottom: 14 }}>
          {msg.texto}
        </div>
      )}

      <div className="panel">
        <div className="panel-h">
          <div className="seg">
            <button className={aba === 'proximas' ? 'on' : ''} onClick={() => setAba('proximas')}>
              Próximas <span className="num dim">&nbsp;{proximas.length}</span>
            </button>
            <button className={aba === 'historico' ? 'on' : ''} onClick={() => setAba('historico')}>
              Histórico <span className="num dim">&nbsp;{historico.length}</span>
            </button>
          </div>
          <span className="small dim" style={{ marginLeft: 'auto' }}>
            Cancelamento até 2 h antes do início
          </span>
        </div>

        {carregando && <div className="loading">carregando…</div>}
        {erro && <div className="panel-b alert err">{erro}</div>}
        {!carregando && lista.length === 0 && (
          <div className="empty">
            {aba === 'proximas' ? 'Nenhuma reserva futura.' : 'Nenhuma reserva no histórico.'}
          </div>
        )}
        {lista.length > 0 && (
          <div style={{ overflowX: 'auto' }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Quando</th>
                  <th>Laboratório</th>
                  <th>Uso</th>
                  <th>Responsáveis</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {lista.map((r) => {
                  const podeCancelar = new Date(r.inicio).getTime() - agora >= DUAS_HORAS || usuario?.perfil === 'ADMIN';
                  const minha = r.solicitante.id === usuario?.id;
                  return (
                    <tr key={r.id}>
                      <td>
                        <div className="num">{dataCurta(r.inicio)}</div>
                        <div className="small dim num">
                          {hora(r.inicio)}–{hora(r.fim)}
                        </div>
                      </td>
                      <td>
                        {r.laboratorio.nome}
                        <div className="eyebrow">{r.laboratorio.codigo}</div>
                      </td>
                      <td>
                        {r.tipoUso === 'INDIVIDUAL' ? `PC ${String(r.computador?.numero).padStart(2, '0')}` : `Grupo · ${r.vagas} vagas`}
                        <div className="small dim">{r.nivel === 'MEDIO' ? 'Ensino Médio' : 'Superior'}</div>
                      </td>
                      <td className="small">
                        {r.monitor && r.status !== 'PENDENTE' && <div>Técnico: {primeiroNome(r.monitor.nome)}</div>}
                        {r.status === 'PENDENTE' && <div className="dim">Técnico: {r.monitor ? primeiroNome(r.monitor.nome) + ' (aguardando)' : 'a definir'}</div>}
                        {r.professor && <div>Professor: {r.professor.nome}</div>}
                        {!minha && <div className="dim">Reservado por {r.solicitante.nome}</div>}
                        {!r.monitor && !r.professor && minha && <span className="dim">—</span>}
                      </td>
                      <td>
                        <StatusBadge status={r.status} />
                        {r.checkin && <div className="small dim" style={{ marginTop: 4 }}>check-in: PCs {r.checkin.computadores.join(', ')}</div>}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        {aba === 'proximas' && minha && (
                          <button
                            className="btn sm danger"
                            disabled={!podeCancelar || cancelando === r.id}
                            title={podeCancelar ? '' : 'Menos de 2 h para o início: fale com a coordenação.'}
                            onClick={() => cancelar(r)}
                          >
                            {cancelando === r.id ? 'Cancelando…' : 'Cancelar'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
