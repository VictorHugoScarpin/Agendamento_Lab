'use client';

import { useState } from 'react';
import { PedidosPendentes } from '@/components/PedidosPendentes';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { ROTULO_PERFIL, ROTULO_STATUS, isoDia } from '@/lib/format';
import type { Perfil, Relatorio, StatusReserva, Usuario } from '@/lib/types';
import { useDados } from '@/lib/useDados';

const PERFIS: Perfil[] = ['ALUNO', 'ALUNO_MEDIO', 'PROFESSOR', 'MONITOR', 'COORDENACAO_EAD', 'ADMIN'];

export default function CoordenacaoPage() {
  const { usuario } = useAuth();
  const hoje = new Date();
  const [de, setDe] = useState(isoDia(new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - 29)));
  const [ate, setAte] = useState(isoDia(hoje));
  const [busca, setBusca] = useState('');
  const { dados: rel } = useDados<Relatorio>(usuario?.perfil === 'ADMIN' ? `/relatorios/resumo?de=${de}&ate=${ate}` : null);
  const usuarios = useDados<Usuario[]>(usuario?.perfil === 'ADMIN' ? '/usuarios' : null);

  if (usuario?.perfil !== 'ADMIN') return <div className="alert err">Esta área é só para a coordenação.</div>;

  async function mudarPerfil(u: Usuario, perfil: Perfil) {
    await api.patch(`/usuarios/${u.id}/perfil`, { perfil });
    usuarios.recarregar();
  }

  const maxHora = Math.max(1, ...(rel?.porHora.map((h) => h.reservas) ?? [1]));
  const filtrados = (usuarios.dados ?? []).filter((u) => `${u.nome} ${u.email} ${u.ra ?? ''}`.toLowerCase().includes(busca.toLowerCase()));
  const kpis: [string, number, StatusReserva | null][] = rel
    ? [
        ['Reservas no período', rel.total, null],
        ['Concluídas', rel.porStatus.CONCLUIDA, 'CONCLUIDA'],
        ['Faltas', rel.porStatus.FALTA, 'FALTA'],
        ['Cancelamentos', rel.porStatus.CANCELADA, 'CANCELADA'],
      ]
    : [];

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="h1">Coordenação</h1>
        </div>
        <div className="row">
          <input type="date" className="input" style={{ width: 160 }} value={de} onChange={(e) => e.target.value && setDe(e.target.value)} />
          <span className="dim">até</span>
          <input type="date" className="input" style={{ width: 160 }} value={ate} onChange={(e) => e.target.value && setAte(e.target.value)} />
        </div>
      </div>

      <div className="stack">
        <PedidosPendentes modo="coordenacao" />

        <div className="g4">
          {kpis.map(([rotulo, valor]) => (
            <div key={rotulo} className="panel kpi">
              <div className="eyebrow">{rotulo}</div>
              <div className="v">{valor}</div>
            </div>
          ))}
        </div>

        <div className="g2">
          <div className="panel">
            <div className="panel-h">
              <span className="eyebrow">Ocupação por laboratório</span>
            </div>
            <div className="panel-b stack">
              {rel?.porLaboratorio.map((l) => (
                <div key={l.id} className="stack sm">
                  <div className="row between">
                    <span>{l.nome}</span>
                    <span className="num">{l.ocupacao.toLocaleString('pt-BR')}%</span>
                  </div>
                  <div className="bar">
                    <i style={{ width: `${Math.min(100, l.ocupacao)}%` }} />
                  </div>
                  <span className="small dim">
                    {l.reservas} reservas · {l.horasReservadas.toLocaleString('pt-BR')} h reservadas
                    {l.emManutencao ? ` · ${l.emManutencao} PC(s) em manutenção` : ''}
                  </span>
                </div>
              ))}
              <span className="hint">Ocupação = horas de computador reservadas ÷ horas de computador disponíveis no período.</span>
            </div>
          </div>

          <div className="panel">
            <div className="panel-h">
              <span className="eyebrow">Horários de pico (início das reservas)</span>
            </div>
            <div className="panel-b">
              <div className="bars">
                {rel?.porHora.map((h) => (
                  <div key={h.hora} className="col" title={`${h.hora}h · ${h.reservas} reservas`}>
                    <i style={{ height: `${(h.reservas / maxHora) * 100}%` }} />
                    <span>{h.hora}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="g2">
          <div className="panel">
            <div className="panel-h">
              <span className="eyebrow">Reservas por status</span>
            </div>
            <table className="table">
              <tbody>
                {rel &&
                  (Object.keys(rel.porStatus) as StatusReserva[]).map((s) => (
                    <tr key={s}>
                      <td>{ROTULO_STATUS[s]}</td>
                      <td className="num" style={{ textAlign: 'right' }}>
                        {rel.porStatus[s]}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
          <div className="panel">
            <div className="panel-h">
              <span className="eyebrow">Mais faltas no período</span>
            </div>
            {rel?.maisFaltas.length === 0 && <div className="empty">Nenhuma falta registrada.</div>}
            <table className="table">
              <tbody>
                {rel?.maisFaltas.map((f) => (
                  <tr key={`${f.nome}${f.ra}`}>
                    <td>
                      {f.nome} <span className="small dim num">{f.ra ? `· RA ${f.ra}` : ''}</span>
                    </td>
                    <td className="num" style={{ textAlign: 'right' }}>
                      {f.faltas}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="panel">
          <div className="panel-h">
            <span className="eyebrow">Usuários e perfis</span>
            <input className="input" style={{ width: 260, height: 30, marginLeft: 'auto' }} placeholder="Buscar por nome, e-mail ou RA" value={busca} onChange={(e) => setBusca(e.target.value)} />
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>E-mail</th>
                  <th>RA</th>
                  <th>Situação</th>
                  <th>Perfil</th>
                </tr>
              </thead>
              <tbody>
                {filtrados.map((u) => (
                  <tr key={u.id}>
                    <td>{u.nome}</td>
                    <td className="small muted">{u.email}</td>
                    <td className="num small">{u.ra ?? '—'}</td>
                    <td>
                      {u.semPrioridadeAte && new Date(u.semPrioridadeAte) > new Date() ? (
                        <span className="badge warn">Sem prioridade</span>
                      ) : (
                        <span className="badge mute">Normal</span>
                      )}
                    </td>
                    <td>
                      <select className="select" style={{ height: 30, width: 190 }} value={u.perfil} disabled={u.id === usuario.id} onChange={(e) => mudarPerfil(u, e.target.value as Perfil)}>
                        {PERFIS.map((p) => (
                          <option key={p} value={p}>
                            {ROTULO_PERFIL[p]}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
