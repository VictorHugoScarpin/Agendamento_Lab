'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { SeatMap } from '@/components/SeatMap';
import { StatusBadge } from '@/components/StatusBadge';
import { Timeline } from '@/components/Timeline';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { ROTULO_PERFIL, dataCurta, hora, isoDia } from '@/lib/format';
import type { Agenda, Computador, Laboratorio, UsoComputador } from '@/lib/types';
import { useDados } from '@/lib/useDados';

function Conteudo() {
  const { usuario } = useAuth();
  const params = useSearchParams();
  const { dados: labs, recarregar: recarregarLabs } = useDados<Laboratorio[]>('/laboratorios');
  const [labId, setLabId] = useState<string | null>(params.get('lab'));
  const [dia, setDia] = useState(isoDia(new Date()));
  const [pcSel, setPcSel] = useState<Computador | null>(null);
  const gestao = usuario?.perfil === 'MONITOR' || usuario?.perfil === 'ADMIN';

  useEffect(() => {
    if (!labId && labs?.length) setLabId(labs[0].id);
  }, [labs, labId]);
  useEffect(() => setPcSel(null), [labId, dia]);

  const lab = labs?.find((l) => l.id === labId);
  const { dados: agenda } = useDados<Agenda>(labId ? `/laboratorios/${labId}/agenda?data=${dia}` : null);
  const { dados: uso, carregando: carregandoUso } = useDados<UsoComputador>(gestao && pcSel ? `/laboratorios/computadores/${pcSel.id}/uso?data=${dia}` : null);

  async function alternarManutencao(pc: Computador) {
    await api.patch(`/laboratorios/computadores/${pc.id}`, { status: pc.status === 'OK' ? 'MANUTENCAO' : 'OK' });
    await recarregarLabs();
    setPcSel(null);
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="h1">Laboratórios</h1>
        </div>
        <div className="row">
          <div className="seg">
            {labs?.map((l) => (
              <button key={l.id} className={l.id === labId ? 'on' : ''} onClick={() => setLabId(l.id)}>
                {l.nome.replace('Laboratório de ', '')}
              </button>
            ))}
          </div>
          <input type="date" className="input" style={{ width: 160 }} value={dia} onChange={(e) => e.target.value && setDia(e.target.value)} />
        </div>
      </div>

      {lab && (
        <div className="split">
          <div className="stack">
            <div className="panel">
              <div className="panel-h">
                <div className="grow">
                  <div className="h2">{lab.nome}</div>
                  <div className="eyebrow">
                    {lab.codigo} · {lab.bloco} · {lab.computadores.length} computadores · {lab.abre}–{lab.fecha}
                  </div>
                </div>
                <span className="small dim">{gestao ? 'Clique num computador para ver quem usou' : 'Situação agora'}</span>
              </div>
              <div className="panel-b stack sm">
                <SeatMap
                  computadores={lab.computadores}
                  planta={lab.planta}
                  emUso={new Set(lab.agora.computadoresEmUso)}
                  selecionados={pcSel ? new Set([pcSel.numero]) : undefined}
                  onEscolher={gestao ? setPcSel : undefined}
                  clicarOcupados
                />
                <div className="legend">
                  <span>
                    <i style={{ background: '#e8f4ee', borderColor: '#9ccbb2' }} />
                    livre
                  </span>
                  <span>
                    <i style={{ background: '#dbe7f8', borderColor: '#8fb0e0' }} />
                    em uso agora
                  </span>
                  <span>
                    <i style={{ background: 'repeating-linear-gradient(135deg,#eceff3 0 2px,#dfe3e8 2px 4px)', borderColor: 'var(--line)' }} />
                    manutenção
                  </span>
                </div>
              </div>
            </div>

            <div className="panel">
              <div className="panel-h">
                <span className="eyebrow">Agenda · {dataCurta(`${dia}T12:00:00`)}</span>
              </div>
              <div className="panel-b">
                <Timeline abre={lab.abre} fecha={lab.fecha} blocos={(agenda?.reservas ?? []).filter((r) => r.status !== 'FALTA')} mostrarAgora={dia === isoDia(new Date())} />
              </div>
              {agenda && agenda.reservas.length === 0 && <div className="empty">Nenhuma reserva neste dia.</div>}
              {agenda?.reservas.map((r) => (
                <div key={r.id} className="list-item">
                  <div className="when">
                    <b>{hora(r.inicio)}</b>
                    <span>até {hora(r.fim)}</span>
                  </div>
                  <div className="grow">
                    <div>{r.tipoUso === 'INDIVIDUAL' ? `Uso individual · PC ${String(r.computador?.numero).padStart(2, '0')}` : `Turma / grupo · ${r.vagas} vagas`}</div>
                    <div className="small dim">
                      {r.solicitante.nome} · {ROTULO_PERFIL[r.solicitante.perfil]}
                      {r.nivel === 'MEDIO' ? ' · Ensino Médio' : ''}
                    </div>
                  </div>
                  <StatusBadge status={r.status} />
                </div>
              ))}
            </div>
          </div>

          <aside className="panel sticky">
            <div className="panel-h">
              <span className="eyebrow">{pcSel ? `PC ${String(pcSel.numero).padStart(2, '0')}` : 'Computador'}</span>
            </div>
            {!gestao && <div className="panel-b small muted">O histórico de uso de cada computador é visível para os técnicos e para a coordenação.</div>}
            {gestao && !pcSel && <div className="panel-b small muted">Selecione um computador no mapa para ver quem usou neste dia e quem era o responsável.</div>}
            {gestao && pcSel && (
              <>
                <div className="panel-b stack sm">
                  {carregandoUso && <div className="dim small">carregando…</div>}
                  {uso && uso.reservas.length === 0 && <div className="small muted">Nenhum uso registrado neste dia.</div>}
                  {uso?.reservas.map((r) => (
                    <div key={r.id} className="panel" style={{ background: 'var(--panel-2)' }}>
                      <div className="panel-b stack sm small">
                        <div className="row between">
                          <span className="num">
                            {hora(r.inicio)}–{hora(r.fim)}
                          </span>
                          <StatusBadge status={r.status} />
                        </div>
                        <div>
                          {r.solicitante.nome} {r.solicitante.ra && <span className="dim num">· RA {r.solicitante.ra}</span>}
                        </div>
                        <div className="dim">
                          Técnico: {r.checkin?.monitor.nome ?? r.monitor?.nome ?? '—'}
                          {r.professor ? ` · Professor: ${r.professor.nome}` : ''}
                        </div>
                        {r.vistoria && (
                          <div className={r.vistoria.semProblemas ? 'dim' : ''} style={r.vistoria.semProblemas ? undefined : { color: 'var(--warn)' }}>
                            Vistoria: {r.vistoria.semProblemas ? 'sem problemas' : r.vistoria.observacoes}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                {usuario?.perfil === 'ADMIN' && (
                  <div className="panel-f">
                    <button className="btn sm block" onClick={() => alternarManutencao(pcSel)}>
                      {pcSel.status === 'OK' ? 'Marcar como em manutenção' : 'Liberar computador'}
                    </button>
                  </div>
                )}
              </>
            )}
          </aside>
        </div>
      )}
    </>
  );
}

export default function LaboratoriosPage() {
  return (
    <Suspense fallback={<div className="loading">carregando…</div>}>
      <Conteudo />
    </Suspense>
  );
}
