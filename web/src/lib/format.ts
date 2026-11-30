import type { Perfil, StatusReserva } from './types';

export const ROTULO_PERFIL: Record<Perfil, string> = {
  ALUNO: 'Aluno do Ensino Superior',
  ALUNO_MEDIO: 'Aluno do Ensino Médio',
  COORDENACAO_EAD: 'Coordenação EAD',
  PROFESSOR: 'Professor',
  MONITOR: 'Técnico',
  ADMIN: 'Coordenação',
};

export const ROTULO_STATUS: Record<StatusReserva, string> = {
  PENDENTE: 'Aguardando aprovação',
  CONFIRMADA: 'Confirmada',
  REALOCADA: 'Realocada',
  CANCELADA: 'Cancelada',
  RECUSADA: 'Recusada',
  CONCLUIDA: 'Concluída',
  FALTA: 'Falta',
};

export const TOM_STATUS: Record<StatusReserva, 'ok' | 'warn' | 'err' | 'info' | 'mute'> = {
  PENDENTE: 'warn',
  CONFIRMADA: 'ok',
  REALOCADA: 'err',
  CANCELADA: 'mute',
  RECUSADA: 'err',
  CONCLUIDA: 'info',
  FALTA: 'err',
};

const d = (v: string | Date) => (typeof v === 'string' ? new Date(v) : v);

export const hora = (v: string | Date) => d(v).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

export const dataCurta = (v: string | Date) =>
  d(v).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' }).replace('.', '');

export const dataLonga = (v: string | Date) =>
  d(v).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

/** Date -> "2026-11-30" no fuso local. */
export const isoDia = (v: Date) => v.toLocaleDateString('sv-SE');

/** "2026-11-30" + "14:30" -> ISO com o fuso do navegador. */
export const juntar = (dia: string, hm: string) => new Date(`${dia}T${hm}:00`).toISOString();

export const hmParaMin = (hm: string) => {
  const [h, m] = hm.split(':').map(Number);
  return h * 60 + m;
};

export const minParaHm = (min: number) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

export const minutosDoDia = (v: string | Date) => d(v).getHours() * 60 + d(v).getMinutes();

export const primeiroNome = (nome: string) => nome.split(' ')[0];

export function saudacao(agora = new Date()) {
  const h = agora.getHours();
  return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
}
