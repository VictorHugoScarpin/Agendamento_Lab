'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { ROTULO_PERFIL, dataCurta, hora } from '@/lib/format';
import type { Pedido } from '@/lib/types';
import { useDados } from '@/lib/useDados';

/**
 * Pedidos individuais aguardando aprovação. Cada pedido já cai para um técnico, distribuído por igual
 * (menos atendimentos na semana e livre no horário).
 * - técnico: vê e decide só os pedidos atribuídos a ele;
 * - coordenação: vê todos e pode trocar o técnico antes de aprovar.
 */
export function PedidosPendentes({ modo }: { modo: 'tecnico' | 'coordenacao' }) {
  const coordenacao = modo === 'coordenacao';
  const { dados, recarregar } = useDados<Pedido[]>('/reservas/pendentes');
  const [escolha, setEscolha] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<{ tipo: 'ok' | 'err'; texto: string } | null>(null);

  useEffect(() => {
    if (!dados) return;
    setEscolha((atual) => {
      const novo = { ...atual };
      for (const p of dados) if (!novo[p.id] && p.monitor) novo[p.id] = p.monitor.id;
      return novo;
    });
  }, [dados]);

  async function aprovar(p: Pedido) {
    setMsg(null);
    try {
      await api.patch(`/reservas/${p.id}/aprovar`, coordenacao ? { responsavelId: escolha[p.id] || undefined } : {});
      const nome = p.candidatos.find((c) => c.id === escolha[p.id])?.nome;
      setMsg({ tipo: 'ok', texto: `Pedido de ${p.solicitante.nome} aprovado${nome ? ` · responsável: ${nome}` : ''}.` });
      recarregar();
    } catch (e) {
      setMsg({ tipo: 'err', texto: (e as Error).message });
    }
  }

  async function recusar(p: Pedido) {
    const motivo = prompt('Motivo da recusa (opcional):');
    if (motivo === null) return;
    setMsg(null);
    try {
      await api.patch(`/reservas/${p.id}/recusar`, { motivo: motivo || undefined });
      setMsg({ tipo: 'ok', texto: 'Pedido recusado.' });
      recarregar();
    } catch (e) {
      setMsg({ tipo: 'err', texto: (e as Error).message });
    }
  }

  return (
    <div className="panel">
      <div className="panel-h">
        <span className="eyebrow">{coordenacao ? 'Pedidos aguardando os técnicos' : 'Pedidos para você aprovar'}</span>
        <span className="small dim">
          {coordenacao
            ? 'Cada pedido cai automaticamente para o técnico com menos atendimentos na semana. Você pode trocar e aprovar.'
            : 'Distribuídos automaticamente entre os técnicos. Ao aprovar, você é o responsável pelo atendimento.'}
        </span>
        <span className={`badge ${dados?.length ? 'warn' : 'mute'}`} style={{ marginLeft: 'auto' }}>
          {dados?.length ?? 0}
        </span>
      </div>
      {msg && (
        <div className="panel-b" style={{ paddingBottom: 0 }}>
          <div className={`alert ${msg.tipo}`}>{msg.texto}</div>
        </div>
      )}
      {dados?.length === 0 && <div className="empty">{coordenacao ? 'Nenhum pedido esperando.' : 'Nenhum pedido para você agora.'}</div>}
      {dados?.map((p) => (
        <div key={p.id} className="list-item" style={{ flexWrap: 'wrap' }}>
          <div className="when">
            <b>{hora(p.inicio)}</b>
            <span>{dataCurta(p.inicio)}</span>
          </div>
          <div className="grow" style={{ minWidth: 240 }}>
            <div>
              {p.solicitante.nome}{' '}
              <span className="small dim">
                · {ROTULO_PERFIL[p.solicitante.perfil]} · RA {p.solicitante.ra ?? '—'}
              </span>
              {p.nivel === 'MEDIO' && (
                <span className="badge warn" style={{ marginLeft: 8 }}>
                  Ensino Médio
                </span>
              )}
            </div>
            <div className="small dim">
              {p.laboratorio.nome} · PC {p.computador?.numero} · {hora(p.inicio)}–{hora(p.fim)}
            </div>
            {p.observacoes && <div className="small muted">“{p.observacoes}”</div>}
          </div>
          {coordenacao ? (
            <div className="field" style={{ width: 310 }}>
              <label htmlFor={`resp-${p.id}`} className="small">
                Responsável
              </label>
              <select id={`resp-${p.id}`} className="select" value={escolha[p.id] ?? ''} onChange={(e) => setEscolha({ ...escolha, [p.id]: e.target.value })}>
                <option value="">Escolha…</option>
                {[...p.candidatos]
                  .sort((a, b) => a.carga - b.carga || a.nome.localeCompare(b.nome))
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nome} · {c.carga} na semana{c.ocupado ? ' · ocupado no horário' : ''}
                      {c.id === p.monitor?.id ? ' (sugerido)' : ''}
                    </option>
                  ))}
              </select>
            </div>
          ) : null}
          <div className="row">
            <button className="btn sm primary" disabled={coordenacao && !escolha[p.id]} onClick={() => aprovar(p)}>
              Aprovar
            </button>
            <button className="btn sm ghost" onClick={() => recusar(p)}>
              Recusar
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
