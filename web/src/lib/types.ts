export type Perfil = 'ALUNO' | 'ALUNO_MEDIO' | 'COORDENACAO_EAD' | 'PROFESSOR' | 'MONITOR' | 'ADMIN';
export type StatusReserva = 'PENDENTE' | 'CONFIRMADA' | 'REALOCADA' | 'CANCELADA' | 'RECUSADA' | 'CONCLUIDA' | 'FALTA';
export type Nivel = 'SUPERIOR' | 'MEDIO';
export type TipoUso = 'INDIVIDUAL' | 'GRUPO';

export interface Usuario {
  id: string;
  nome: string;
  email: string;
  ra: string | null;
  telefone: string | null;
  perfil: Perfil;
  semPrioridadeAte: string | null;
  criadoEm: string;
}

export interface Computador {
  id: string;
  numero: number;
  fila: number;
  coluna: number;
  /** Para onde o aluno olha (o monitor fica desse lado). NORTE = quadro. */
  orientacao: 'NORTE' | 'SUL' | 'LESTE' | 'OESTE';
  bancada: string | null;
  status: 'OK' | 'MANUTENCAO';
}

/** Planta da sala, usada para desenhar o mapa. */
export interface Planta {
  colunas: string;
  linhas: number;
  gapLinhas: number;
}

export interface Laboratorio {
  id: string;
  codigo: string;
  nome: string;
  tipo: 'INFORMATICA' | 'REDES';
  bloco: string | null;
  abre: string;
  fecha: string;
  colunas: number;
  planta: Planta | null;
  computadores: Computador[];
  agora: { aberto: boolean; vagasEmUso: number; computadoresEmUso: number[]; capacidade: number };
}

export interface ItemAgenda {
  id: string;
  inicio: string;
  fim: string;
  vagas: number;
  tipoUso: TipoUso;
  nivel: Nivel;
  status: StatusReserva;
  computador: { id: string; numero: number } | null;
  computadoresCheckin: number[];
  solicitante: { nome: string; perfil: Perfil };
}

export interface Agenda {
  laboratorio: { id: string; codigo: string; nome: string; abre: string; fecha: string };
  reservas: ItemAgenda[];
}

export interface Reserva {
  id: string;
  inicio: string;
  fim: string;
  nivel: Nivel;
  tipoUso: TipoUso;
  vagas: number;
  prioridade: number;
  observacoes: string | null;
  status: StatusReserva;
  criadoEm: string;
  laboratorio: { id: string; codigo: string; nome: string };
  computador: { id: string; numero: number } | null;
  solicitante: { id: string; nome: string; perfil: Perfil; ra: string | null };
  professor: { id: string; nome: string } | null;
  monitor: { id: string; nome: string } | null;
  checkin: { computadores: number[]; realizadoEm: string } | null;
  vistoria: { semProblemas: boolean; observacoes: string | null; realizadaEm: string } | null;
}

export interface CandidatoResponsavel {
  id: string;
  nome: string;
  carga: number;
  ocupado: boolean;
}

export type Pedido = Reserva & { candidatos: CandidatoResponsavel[] };

export interface Pessoa {
  id: string;
  nome: string;
}

export interface Relatorio {
  periodo: { de: string; ate: string; dias: number };
  total: number;
  porStatus: Record<StatusReserva, number>;
  porLaboratorio: { id: string; codigo: string; nome: string; reservas: number; horasReservadas: number; ocupacao: number; emManutencao: number }[];
  porHora: { hora: number; reservas: number }[];
  maisFaltas: { nome: string; ra: string | null; faltas: number }[];
}

export interface UsoComputador {
  computador: { id: string; numero: number; laboratorio: string };
  reservas: (Reserva & { checkin: (Reserva['checkin'] & { monitor: Pessoa }) | null })[];
}
