import { Perfil, StatusReserva } from '@prisma/client';

/** Regras de negócio do SGL (ver docs/produto/regras-de-negocio.md). */
export const REGRAS = {
  BLOCO_MIN: 30,
  MAX_DURACAO_HORAS: 4,
  MAX_DIAS_ANTECEDENCIA: 60,
  CANCELAMENTO_MIN_HORAS: 2,
  PRIORIDADE_ANTECEDENCIA_HORAS: 48,
  LIMITE_SEMANAL_HORAS: 6,
  TOLERANCIA_CHECKIN_MIN: 15,
  SUSPENSAO_FALTA_DIAS: 30,
  WHATSAPP_ANTECEDENCIA_HORAS: 24,
} as const;

/** Status que ocupam vaga no laboratório. */
export const STATUS_ATIVOS: StatusReserva[] = ['PENDENTE', 'CONFIRMADA'];

const HORA = 3_600_000;
const MIN = 60_000;

export const ROTULO_PERFIL: Record<Perfil, string> = {
  ALUNO: 'Aluno',
  COORDENACAO_EAD: 'Coordenação EAD',
  ALUNO_MEDIO: 'Aluno do Ensino Médio',
  PROFESSOR: 'Professor',
  MONITOR: 'Técnico',
  ADMIN: 'Coordenação',
};

/** RN03 — hierarquia: Coordenação EAD (dias de prova) e coordenação > professor > alunos. Quem está com falta recente perde a prioridade (RN08). */
export function prioridadeDe(perfil: Perfil, semPrioridadeAte: Date | null, agora: Date): number {
  if (semPrioridadeAte && semPrioridadeAte > agora) return 1;
  if (perfil === 'COORDENACAO_EAD' || perfil === 'ADMIN') return 3;
  if (perfil === 'PROFESSOR') return 2;
  return 1;
}

export const hmParaMin = (hm: string) => {
  const [h, m] = hm.split(':').map(Number);
  return h * 60 + m;
};

export const minutosDoDia = (d: Date) => d.getHours() * 60 + d.getMinutes();

export const mesmoDia = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

export const sobrepoe = (aIni: Date, aFim: Date, bIni: Date, bFim: Date) => aIni < bFim && bIni < aFim;

export const horasEntre = (ini: Date, fim: Date) => (fim.getTime() - ini.getTime()) / HORA;

/** Segunda-feira 00:00 da semana da data. */
export function inicioDaSemana(d: Date): Date {
  const r = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const diaSemana = (r.getDay() + 6) % 7; // segunda = 0
  r.setDate(r.getDate() - diaSemana);
  return r;
}

/** RN01 — valida data e horário da reserva. Retorna a mensagem de erro ou null. */
export function validarHorario(lab: { abre: string; fecha: string }, inicio: Date, fim: Date, agora: Date): string | null {
  if (isNaN(inicio.getTime()) || isNaN(fim.getTime())) return 'Data ou horário inválido.';
  if (fim <= inicio) return 'O horário final precisa ser depois do inicial.';
  if (!mesmoDia(inicio, fim)) return 'A reserva precisa começar e terminar no mesmo dia.';
  if (inicio <= agora) return 'Esse horário já passou.';
  const quebrado = (d: Date) => d.getSeconds() !== 0 || d.getMilliseconds() !== 0 || minutosDoDia(d) % REGRAS.BLOCO_MIN !== 0;
  if (quebrado(inicio) || quebrado(fim)) return 'Use blocos de 30 minutos (ex.: 08:00, 08:30).';
  if (minutosDoDia(inicio) < hmParaMin(lab.abre) || minutosDoDia(fim) > hmParaMin(lab.fecha)) {
    return `O laboratório funciona das ${lab.abre} às ${lab.fecha}.`;
  }
  if (horasEntre(inicio, fim) > REGRAS.MAX_DURACAO_HORAS) return `Cada reserva pode ter no máximo ${REGRAS.MAX_DURACAO_HORAS} horas.`;
  if (inicio.getTime() - agora.getTime() > REGRAS.MAX_DIAS_ANTECEDENCIA * 24 * HORA) {
    return `Só é possível reservar com até ${REGRAS.MAX_DIAS_ANTECEDENCIA} dias de antecedência.`;
  }
  return null;
}

/** RN09 — o próprio solicitante cancela até 2 h antes; a coordenação, a qualquer momento. */
export function podeCancelar(inicio: Date, agora: Date, ehCoordenacao: boolean): boolean {
  return ehCoordenacao || inicio.getTime() - agora.getTime() >= REGRAS.CANCELAMENTO_MIN_HORAS * HORA;
}

/** RN03 — a prioridade só desloca reservas feitas para daqui a mais de 48 h. */
export function prioridadeVale(inicio: Date, agora: Date): boolean {
  return inicio.getTime() - agora.getTime() >= REGRAS.PRIORIDADE_ANTECEDENCIA_HORAS * HORA;
}

/** RN06/RN08 — janela de check-in: de 15 min antes até 15 min depois do início. */
export function dentroDoCheckin(inicio: Date, agora: Date): boolean {
  const t = REGRAS.TOLERANCIA_CHECKIN_MIN * MIN;
  return agora.getTime() >= inicio.getTime() - t && agora.getTime() <= inicio.getTime() + t;
}

export interface ReservaExistente {
  id: string;
  vagas: number;
  prioridade: number;
  computadorId: string | null;
  criadoEm: Date;
}

/**
 * RN02 + RN03 — decide se a nova reserva cabe no horário.
 * Retorna [] se cabe sem mexer em ninguém, a lista de reservas a realocar se a prioridade resolve,
 * ou null se não há como encaixar.
 */
export function escolherRealocacoes(p: {
  capacidade: number;
  novaVagas: number;
  novaPrioridade: number;
  novoComputadorId: string | null;
  podeUsarPrioridade: boolean;
  existentes: ReservaExistente[];
}): string[] | null {
  const ocupadas = p.existentes.reduce((s, e) => s + e.vagas, 0);
  let faltam = ocupadas + p.novaVagas - p.capacidade;
  const donoDoPc = p.novoComputadorId ? p.existentes.find((e) => e.computadorId === p.novoComputadorId) : undefined;

  if (faltam <= 0 && !donoDoPc) return [];
  if (!p.podeUsarPrioridade) return null;

  const escolhidas: string[] = [];
  if (donoDoPc) {
    if (donoDoPc.prioridade >= p.novaPrioridade) return null;
    escolhidas.push(donoDoPc.id);
    faltam -= donoDoPc.vagas;
  }

  const candidatas = p.existentes
    .filter((e) => e.prioridade < p.novaPrioridade && !escolhidas.includes(e.id))
    .sort((a, b) => a.prioridade - b.prioridade || b.criadoEm.getTime() - a.criadoEm.getTime());

  for (const c of candidatas) {
    if (faltam <= 0) break;
    escolhidas.push(c.id);
    faltam -= c.vagas;
  }
  return faltam <= 0 ? escolhidas : null;
}

export interface CandidatoResponsavel {
  id: string;
  nome: string;
  /** Atendimentos já atribuídos na semana. */
  carga: number;
  /** Já atende em outro laboratório no mesmo horário. */
  ocupado: boolean;
}

/**
 * RN05 — distribui os pedidos por igual entre os técnicos: quem está livre no horário
 * e tem menos atendimentos na semana; empate pelo nome. Ninguém escolhe o próprio monitor.
 */
export function escolherResponsavel(candidatos: CandidatoResponsavel[]): CandidatoResponsavel | null {
  const livres = candidatos.filter((c) => !c.ocupado);
  const lista = livres.length ? livres : candidatos;
  if (!lista.length) return null;
  return [...lista].sort((a, b) => a.carga - b.carga || a.nome.localeCompare(b.nome, 'pt-BR'))[0];
}
