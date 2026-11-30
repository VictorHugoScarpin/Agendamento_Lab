'use client';

import { useState } from 'react';
import { PedidosPendentes } from '@/components/PedidosPendentes';
import { SeatMap } from '@/components/SeatMap';
import { StatusBadge } from '@/components/StatusBadge';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { ROTULO_PERFIL, dataCurta, hora, isoDia } from '@/lib/format';
import type { Laboratorio, Reserva } from '@/lib/types';
import { useDados } from '@/lib/useDados';

const QUINZE_MIN = 15 * 60_000;

function Checkin({ reserva, lab, aoConcluir }: { reserva: Reserva; lab: Laboratorio; aoConcluir: () => void }) {
  const [sel, setSel] = useState<Set<number>>(new Set(reserva.computador ? [reserva.computador.numero] : []));
  const [erro, setErro] = useState<string | null>(null);

  async function confirmar() {
    setErro(null);
    try {
      await api.post(`/monitoria/reservas/${reserva.id}/checkin`, { computadores: [...sel] });
      aoConcluir();
    } catch (e) {
      setErro((e as Error).message);
    }
  }

  return (
    <div className="stack sm" style={{ padding: '0 16px 16px' }}>
      <span className="small muted">
        Marque os computadores em uso ({sel.size}/{reserva.vagas}).
      </span>
      <div style={{ maxWidth: 520 }}>
        <SeatMap
          computadores={lab.computadores}
          planta={lab.planta}
          selecionados={sel}
          compacto
          onEscolher={(pc) => {
            const n = new Set(sel);
            if (n.has(pc.numero)) n.delete(pc.numero);
            else if (n.size < reserva.vagas) n.add(pc.numero);
            setSel(n);
          }}
        />
      </div>
      {erro && <div className="alert err">{erro}</div>}
      <div>
        <button className="btn primary sm" disabled={!sel.size} onClick={confirmar}>
          Confirmar check-in
        </button>
      </div>
    </div>
  );
}

function Vistoria({ reserva, aoConcluir }: { reserva: Reserva; aoConcluir: () => void }) {
  const [obs, setObs] = useState('');
  const [erro, setErro] = useState<string | null>(null);

  async function enviar(semProblemas: boolean) {
    setErro(null);
    try {
      await api.post(`/monitoria/reservas/${reserva.id}/vistoria`, { semProblemas, observacoes: obs || undefined });
      aoConcluir();
    } catch (e) {
      setErro((e as Error).message);
    }
  }

  return (
    <div className="stack sm" style={{ padding: '0 16px 16px', maxWidth: 560 }}>
      <textarea className="textarea" placeholder="Algum problema? Ex.: mouse do PC 07 com defeito" value={obs} onChange={(e) => setObs(e.target.value)} />
      {erro && <div className="alert err">{erro}</div>}
      <div className="row">
        <button className="btn primary sm" onClick={() => enviar(true)}>
          Tudo certo
        </button>
        <button className="btn sm danger" onClick={() => enviar(false)}>
          Registrar problema
        </button>
      </div>
    </div>
  );
}

export default function MonitorPage() {
  const { usuario } = useAuth();
  const [dia, setDia] = useState(isoDia(new Date()));
  const [aberto, setAberto] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ tipo: 'ok' | 'err'; texto: string } | null>(null);
  const { dados: labs } = useDados<Laboratorio[]>('/laboratorios');
  const doDia = useDados<Reserva[]>(`/monitoria/dia?data=${dia}`);

  if (usuario && usuario.perfil !== 'MONITOR' && usuario.perfil !== 'ADMIN') {
    return <div className="alert err">Esta área é só para técnicos e coordenação.</div>;
  }

  const concluir = () => {
    setAberto(null);
    doDia.recarregar();
  };
  const agora = Date.now();

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="h1">Painel do técnico</h1>
        </div>
      </div>
      {msg && (
        <div className={`alert ${msg.tipo}`} style={{ marginBottom: 14 }}>
          {msg.texto}
        </div>
      )}

      <div className="stack">
        {usuario?.perfil === 'MONITOR' && <PedidosPendentes modo="tecnico" />}

        <div className="panel">
          <div className="panel-h">
            <span className="eyebrow">Reservas do dia · check-in e vistoria</span>
            <input type="date" className="input" style={{ width: 160, height: 30, marginLeft: 'auto' }} value={dia} onChange={(e) => e.target.value && setDia(e.target.value)} />
          </div>
          {doDia.dados?.length === 0 && <div className="empty">Nenhuma reserva confirmada neste dia.</div>}
          {doDia.dados?.map((r) => {
            const ini = new Date(r.inicio).getTime();
            const janelaCheckin = agora >= ini - QUINZE_MIN && agora <= ini + QUINZE_MIN;
            const lab = labs?.find((l) => l.id === r.laboratorio.id);
            const acao = r.status === 'CONFIRMADA' && !r.checkin ? 'checkin' : r.checkin && !r.vistoria ? 'vistoria' : null;
            return (
              <div key={r.id} style={{ borderBottom: '1px solid var(--line)' }}>
                <div className="list-item" style={{ borderBottom: 0 }}>
                  <div className="when">
                    <b>{hora(r.inicio)}</b>
                    <span>até {hora(r.fim)}</span>
                  </div>
                  <div className="grow">
                    <div>
                      {r.solicitante.nome} <span className="small dim">· {ROTULO_PERFIL[r.solicitante.perfil]}</span>
                      {r.monitor?.id === usuario?.id && (
                        <span className="badge accent" style={{ marginLeft: 8 }}>
                          Você é o técnico responsável
                        </span>
                      )}
                    </div>
                    <div className="small dim">
                      {r.laboratorio.nome} · {r.tipoUso === 'INDIVIDUAL' ? `PC ${String(r.computador?.numero).padStart(2, '0')}` : `${r.vagas} vagas`}
                      {r.professor ? ` · Prof. ${r.professor.nome}` : ''}
                      {r.checkin ? ` · em uso: ${r.checkin.computadores.join(', ')}` : ''}
                    </div>
                  </div>
                  <StatusBadge status={r.status} />
                  {acao === 'checkin' && (
                    <button
                      className="btn sm primary"
                      disabled={!janelaCheckin}
                      title={janelaCheckin ? '' : 'O check-in abre 15 min antes e fecha 15 min depois do início'}
                      onClick={() => setAberto(aberto === r.id ? null : r.id)}
                    >
                      Check-in
                    </button>
                  )}
                  {acao === 'vistoria' && (
                    <button className="btn sm" onClick={() => setAberto(aberto === r.id ? null : r.id)}>
                      Vistoria
                    </button>
                  )}
                </div>
                {aberto === r.id && acao === 'checkin' && lab && <Checkin reserva={r} lab={lab} aoConcluir={concluir} />}
                {aberto === r.id && acao === 'vistoria' && <Vistoria reserva={r} aoConcluir={concluir} />}
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}
