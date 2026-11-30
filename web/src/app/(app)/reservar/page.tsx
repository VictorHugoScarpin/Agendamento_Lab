'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useMemo, useState } from 'react';
import { Icon } from '@/components/Icon';
import { SeatMap } from '@/components/SeatMap';
import { TERMO_DE_RESPONSABILIDADE } from '@/content/regras';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { dataCurta, hmParaMin, isoDia, juntar, minParaHm, minutosDoDia } from '@/lib/format';
import type { Agenda, Laboratorio, Nivel, Pessoa, Reserva, TipoUso } from '@/lib/types';
import { useDados } from '@/lib/useDados';

const MAX_MIN = 4 * 60;
const ATIVAS = ['PENDENTE', 'CONFIRMADA'];

function Passo({ n, titulo, feito, children }: { n: number; titulo: string; feito?: boolean; children: React.ReactNode }) {
  return (
    <div className={`step ${feito ? 'done' : ''}`}>
      <div className="step-n">{feito ? <Icon nome="check" tamanho={14} /> : n}</div>
      <div className="grow stack sm">
        <div className="h2">{titulo}</div>
        {children}
      </div>
    </div>
  );
}

function Formulario() {
  const { usuario } = useAuth();
  const params = useSearchParams();
  const { dados: labs } = useDados<Laboratorio[]>('/laboratorios');
  const { dados: professores } = useDados<Pessoa[]>('/usuarios/professores');

  const hoje = isoDia(new Date());
  const podeGrupo = usuario?.perfil === 'COORDENACAO_EAD' || usuario?.perfil === 'PROFESSOR' || usuario?.perfil === 'ADMIN';
  const coordEad = usuario?.perfil === 'COORDENACAO_EAD';
  const alunoMedio = usuario?.perfil === 'ALUNO_MEDIO';

  const [labId, setLabId] = useState<string | null>(params.get('lab'));
  const [dia, setDia] = useState(hoje);
  const [ini, setIni] = useState<number | null>(null);
  const [fim, setFim] = useState<number | null>(null);
  const [nivel, setNivel] = useState<Nivel>(alunoMedio ? 'MEDIO' : 'SUPERIOR');
  const [tipoUso, setTipoUso] = useState<TipoUso>(usuario?.perfil === 'PROFESSOR' || usuario?.perfil === 'COORDENACAO_EAD' ? 'GRUPO' : 'INDIVIDUAL');
  const [vagas, setVagas] = useState(10);
  const [pc, setPc] = useState<{ id: string; numero: number } | null>(null);
  const [professorId, setProfessorId] = useState(usuario?.perfil === 'PROFESSOR' ? usuario.id : '');
  const [obs, setObs] = useState('');
  const [termo, setTermo] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [criada, setCriada] = useState<Reserva | null>(null);

  useEffect(() => {
    if (!labId && labs?.length) setLabId(labs[0].id);
  }, [labs, labId]);

  const lab = labs?.find((l) => l.id === labId) ?? null;
  const { dados: agenda, recarregar: recarregarAgenda } = useDados<Agenda>(labId ? `/laboratorios/${labId}/agenda?data=${dia}` : null);

  // limpa escolhas dependentes
  useEffect(() => {
    setIni(null);
    setFim(null);
    setPc(null);
  }, [labId, dia]);
  useEffect(() => setPc(null), [ini, fim]);
  useEffect(() => {
    if (nivel === 'MEDIO' && !alunoMedio) setTipoUso('GRUPO');
  }, [nivel, alunoMedio]);

  const capacidade = lab?.agora.capacidade ?? 0;
  const ativas = useMemo(() => (agenda?.reservas ?? []).filter((r) => ATIVAS.includes(r.status)), [agenda]);

  const slots = useMemo(() => {
    if (!lab) return [];
    const agoraMin = dia === hoje ? minutosDoDia(new Date()) : -1;
    const lista: { m: number; ocupacao: number; passado: boolean }[] = [];
    for (let m = hmParaMin(lab.abre); m < hmParaMin(lab.fecha); m += 30) {
      const ocupacao = ativas
        .filter((r) => minutosDoDia(r.inicio) < m + 30 && minutosDoDia(r.fim) > m)
        .reduce((s, r) => s + r.vagas, 0);
      lista.push({ m, ocupacao, passado: m <= agoraMin });
    }
    return lista;
  }, [lab, ativas, dia, hoje]);

  const noIntervalo = (r: { inicio: string; fim: string }) => ini !== null && fim !== null && minutosDoDia(r.inicio) < fim && minutosDoDia(r.fim) > ini;
  const pcsOcupados = useMemo(() => {
    const s = new Set<number>();
    ativas.filter(noIntervalo).forEach((r) => r.computador && s.add(r.computador.numero));
    return s;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ativas, ini, fim]);
  const picoNoIntervalo = ini === null || fim === null ? 0 : Math.max(0, ...slots.filter((s) => s.m >= ini && s.m < fim).map((s) => s.ocupacao));
  const livresNoIntervalo = Math.max(0, capacidade - picoNoIntervalo);

  function clicarSlot(m: number) {
    setErro(null);
    if (ini === null || fim === null || fim - ini > 30 || m < ini) {
      setIni(m);
      setFim(m + 30);
      return;
    }
    if (m + 30 - ini > MAX_MIN) {
      setErro('Cada reserva pode ter no máximo 4 horas.');
      return;
    }
    setFim(m + 30);
  }

  const dias = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    return isoDia(d);
  });

  const faltando: string[] = [];
  if (!lab) faltando.push('laboratório');
  if (ini === null) faltando.push('horário');
  if (tipoUso === 'INDIVIDUAL' && !pc) faltando.push('computador');
  if (nivel === 'MEDIO' && tipoUso === 'GRUPO' && !professorId) faltando.push('professor responsável');
  if (!termo) faltando.push('aceite do termo');

  async function enviar() {
    if (!lab || ini === null || fim === null) return;
    setErro(null);
    setEnviando(true);
    try {
      const r = await api.post<Reserva>('/reservas', {
        laboratorioId: lab.id,
        inicio: juntar(dia, minParaHm(ini)),
        fim: juntar(dia, minParaHm(fim)),
        nivel,
        tipoUso,
        vagas: tipoUso === 'GRUPO' ? vagas : undefined,
        computadorId: tipoUso === 'INDIVIDUAL' ? pc?.id : undefined,
        professorId: nivel === 'MEDIO' && tipoUso === 'GRUPO' ? professorId : undefined,
        observacoes: obs || undefined,
        termoAceito: termo,
      });
      setCriada(r);
      window.scrollTo({ top: 0 });
      setTermo(false);
      setObs('');
      setIni(null);
      setFim(null);
      recarregarAgenda();
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      setEnviando(false);
    }
  }

  if (!usuario) return null;

  if (criada) {
    return (
      <div className="panel" style={{ maxWidth: 640 }}>
        <div className="panel-b stack">
          <span className={`badge ${criada.status === 'PENDENTE' ? 'warn' : 'ok'}`}>{criada.status === 'PENDENTE' ? 'Aguardando aprovação' : 'Confirmada'}</span>
          <h1 className="h1">{criada.status === 'PENDENTE' ? 'Pedido enviado.' : 'Reserva confirmada.'}</h1>
          <p className="muted" style={{ margin: 0 }}>
            {criada.laboratorio.nome} · {dataCurta(criada.inicio)} · {new Date(criada.inicio).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}–
            {new Date(criada.fim).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
            {criada.computador ? ` · PC ${String(criada.computador.numero).padStart(2, '0')}` : ` · ${criada.vagas} vagas`}
          </p>
          {criada.status === 'PENDENTE' && (
            <p className="small dim" style={{ margin: 0 }}>
              O pedido foi para um técnico, que vai aprovar e te acompanhar. Você recebe a confirmação por e-mail.
            </p>
          )}
          <div className="row">
            <Link href="/minhas-reservas" className="btn primary">
              Ver minhas reservas
            </Link>
            <button className="btn ghost" onClick={() => setCriada(null)}>
              Fazer outra reserva
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="h1">Nova reserva</h1>
        </div>
      </div>

      <div className="split">
        <div className="panel">
          <div className="panel-b stack" style={{ gap: 26 }}>
            <Passo n={1} titulo="Laboratório" feito={!!lab}>
              <div className="g2" style={{ gap: 10 }}>
                {labs?.map((l) => (
                  <button key={l.id} type="button" className={`choice ${l.id === labId ? 'on' : ''}`} onClick={() => setLabId(l.id)}>
                    <div className="row">
                      <Icon nome={l.tipo === 'REDES' ? 'rede' : 'pc'} />
                      <b style={{ fontWeight: 500 }}>{l.nome}</b>
                    </div>
                    <div className="eyebrow" style={{ marginTop: 4 }}>
                      {l.codigo} · {l.agora.capacidade} computadores · {l.abre}–{l.fecha}
                    </div>
                  </button>
                ))}
              </div>
            </Passo>

            <Passo n={2} titulo="Dia e horário" feito={ini !== null}>
              <div className="row wrap" style={{ gap: 6 }}>
                {dias.map((d) => (
                  <button key={d} type="button" className={`btn sm ${d === dia ? 'primary' : ''}`} onClick={() => setDia(d)}>
                    {d === hoje ? 'Hoje' : dataCurta(`${d}T12:00:00`)}
                  </button>
                ))}
                <input type="date" className="input" style={{ width: 160, height: 28 }} min={hoje} value={dia} onChange={(e) => e.target.value && setDia(e.target.value)} />
              </div>
              <span className="hint">Clique no início e depois no último bloco. A barra azul mostra quanto do laboratório já está reservado.</span>
              <div className="slots">
                {slots.map((s) => {
                  const cheio = s.ocupacao >= capacidade;
                  const dentro = ini !== null && fim !== null && s.m >= ini && s.m < fim;
                  const borda = dentro && (s.m === ini || s.m === fim! - 30);
                  return (
                    <button
                      key={s.m}
                      type="button"
                      className={`slot ${borda ? 'edge' : dentro ? 'in' : ''} ${cheio ? 'cheio' : ''}`}
                      disabled={s.passado}
                      onClick={() => clicarSlot(s.m)}
                      title={`${minParaHm(s.m)} · ${Math.max(0, capacidade - s.ocupacao)} livres`}
                    >
                      {!dentro && <i className="fill" style={{ height: `${capacidade ? Math.min(100, (s.ocupacao / capacidade) * 100) : 0}%` }} />}
                      <span>{minParaHm(s.m)}</span>
                    </button>
                  );
                })}
              </div>
            </Passo>

            <Passo n={3} titulo="Tipo de uso" feito={ini !== null}>
              <div className="row wrap" style={{ gap: 18 }}>
                <div className="field">
                  <span className="label">Nível</span>
                  <div className="seg">
                    <button type="button" className={nivel === 'SUPERIOR' ? 'on' : ''} disabled={alunoMedio} onClick={() => setNivel('SUPERIOR')}>
                      Superior
                    </button>
                    <button type="button" className={nivel === 'MEDIO' ? 'on' : ''} disabled={!podeGrupo && !alunoMedio} onClick={() => setNivel('MEDIO')}>
                      Ensino Médio
                    </button>
                  </div>
                </div>
                <div className="field">
                  <span className="label">Uso</span>
                  <div className="seg">
                    <button type="button" className={tipoUso === 'INDIVIDUAL' ? 'on' : ''} disabled={(nivel === 'MEDIO' && !alunoMedio) || coordEad} onClick={() => setTipoUso('INDIVIDUAL')}>
                      Individual
                    </button>
                    <button type="button" className={tipoUso === 'GRUPO' ? 'on' : ''} disabled={!podeGrupo} onClick={() => setTipoUso('GRUPO')}>
                      Grupo / turma
                    </button>
                  </div>
                </div>
              </div>
              {coordEad && (
                <span className="hint">Reserva para dia de prova do EAD: informe quantos computadores a prova precisa. Tem prioridade sobre as demais reservas.</span>
              )}
              {alunoMedio ? (
                <span className="hint">Como aluno do Ensino Médio, você envia o pedido e um técnico fica responsável por você no laboratório.</span>
              ) : (
                !podeGrupo && <span className="hint">Reservas em grupo são feitas por professores, pela coordenação do EAD e pela coordenação.</span>
              )}
            </Passo>

            {tipoUso === 'INDIVIDUAL' ? (
              <Passo n={4} titulo="Computador" feito={!!pc}>
                {ini === null ? (
                  <span className="hint">Escolha o horário para ver os computadores livres.</span>
                ) : (
                  lab && (
                    <>
                      <SeatMap
                        computadores={lab.computadores}
                        planta={lab.planta}
                        ocupados={pcsOcupados}
                        selecionados={pc ? new Set([pc.numero]) : undefined}
                        onEscolher={(c) => setPc({ id: c.id, numero: c.numero })}
                      />
                      <div className="legend">
                        <span>
                          <i style={{ borderColor: 'var(--ok)' }} />
                          livre
                        </span>
                        <span>
                          <i style={{ background: 'var(--accent)', borderColor: 'var(--accent)' }} />
                          sua escolha
                        </span>
                        <span>
                          <i style={{ background: 'var(--panel-3)', borderColor: 'var(--line)' }} />
                          ocupado
                        </span>
                        <span>
                          <i style={{ background: 'repeating-linear-gradient(135deg,#eceff3 0 2px,#dfe3e8 2px 4px)', borderColor: 'var(--line)' }} />
                          manutenção
                        </span>
                      </div>
                    </>
                  )
                )}
                <div className="alert info">
                  Você não escolhe quem te acompanha: o pedido vai automaticamente para um técnico, que aprova e fica responsável pelo atendimento.
                </div>
              </Passo>
            ) : (
              <Passo n={4} titulo="Vagas e responsável" feito={vagas > 0 && (nivel !== 'MEDIO' || !!professorId)}>
                <div className="row wrap" style={{ gap: 18, alignItems: 'flex-start' }}>
                  <div className="field" style={{ width: 160 }}>
                    <label htmlFor="vagas">Computadores necessários</label>
                    <input
                      id="vagas"
                      className="input num"
                      type="number"
                      min={1}
                      max={capacidade || undefined}
                      value={vagas}
                      onChange={(e) => setVagas(Math.max(1, Number(e.target.value)))}
                    />
                    {ini !== null && (
                      <span className="hint">
                        <span className="num">{livresNoIntervalo}</span> livres no horário
                      </span>
                    )}
                  </div>
                  {nivel === 'MEDIO' && (
                    <div className="field" style={{ minWidth: 260 }}>
                      <label htmlFor="prof">Professor responsável</label>
                      <select id="prof" className="select" value={professorId} onChange={(e) => setProfessorId(e.target.value)}>
                        <option value="">Escolha…</option>
                        {professores?.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.nome}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
                {ini !== null && vagas > livresNoIntervalo && (
                  <div className="alert warn">
                    Faltam vagas nesse horário. Se o seu pedido tiver prioridade e for para daqui a mais de 48 h, reservas com menor prioridade serão
                    realocadas; caso contrário, o pedido será recusado.
                  </div>
                )}
              </Passo>
            )}

            <Passo n={5} titulo="Observações e termo" feito={termo}>
              <textarea className="textarea" placeholder={coordEad ? "Ex.: prova presencial do EAD — Engenharia de Software, 3º período" : "Ex.: preciso de ajuda para configurar o roteador"} value={obs} onChange={(e) => setObs(e.target.value)} maxLength={500} />
              <div className="panel" style={{ background: 'var(--panel-2)' }}>
                <div className="panel-b stack sm small muted">
                  <div className="eyebrow">Termo de responsabilidade</div>
                  {TERMO_DE_RESPONSABILIDADE.map((t, i) => (
                    <div key={i}>
                      <span className="num dim">{String(i + 1).padStart(2, '0')}</span> {t}
                    </div>
                  ))}
                </div>
              </div>
              <label className="check">
                <input type="checkbox" checked={termo} onChange={(e) => setTermo(e.target.checked)} />
                <span>Li e aceito o termo de responsabilidade.</span>
              </label>
            </Passo>
          </div>
        </div>

        <aside className="panel sticky">
          <div className="panel-h">
            <span className="eyebrow">Resumo</span>
          </div>
          <div className="panel-b stack sm small">
            {[
              ['Laboratório', lab?.nome ?? '—'],
              ['Dia', dia === hoje ? 'Hoje' : dataCurta(`${dia}T12:00:00`)],
              ['Horário', ini !== null && fim !== null ? `${minParaHm(ini)} – ${minParaHm(fim)}` : '—'],
              ['Nível', nivel === 'MEDIO' ? 'Ensino Médio' : 'Superior'],
              ['Uso', tipoUso === 'INDIVIDUAL' ? 'Individual' : `Grupo · ${vagas} vagas`],
              ...(tipoUso === 'INDIVIDUAL'
                ? [
                    ['Computador', pc ? `PC ${String(pc.numero).padStart(2, '0')}` : '—'],
                    ['Técnico', 'definido automaticamente'],
                  ]
                : []),
              ...(nivel === 'MEDIO' && tipoUso === 'GRUPO' ? [['Professor', professores?.find((p) => p.id === professorId)?.nome ?? '—']] : []),
            ].map(([k, v]) => (
              <div key={k} className="row between">
                <span className="dim">{k}</span>
                <span style={{ textAlign: 'right' }}>{v}</span>
              </div>
            ))}
          </div>
          <div className="panel-f stack sm">
            {erro && <div className="alert err">{erro}</div>}
            {faltando.length > 0 && <span className="hint">Falta: {faltando.join(', ')}.</span>}
            <button className="btn primary lg block" disabled={faltando.length > 0 || enviando} onClick={enviar}>
              {enviando ? 'Enviando…' : tipoUso === 'INDIVIDUAL' ? 'Enviar pedido' : 'Confirmar reserva'}
            </button>
          </div>
        </aside>
      </div>
    </>
  );
}

export default function ReservarPage() {
  return (
    <Suspense fallback={<div className="loading">carregando…</div>}>
      <Formulario />
    </Suspense>
  );
}
