process.env.TZ = 'America/Sao_Paulo';

import {
  dentroDoCheckin,
  escolherRealocacoes,
  escolherResponsavel,
  inicioDaSemana,
  podeCancelar,
  prioridadeDe,
  prioridadeVale,
  validarHorario,
} from '../src/reservas/regras';

const lab = { abre: '07:30', fecha: '22:30' };
const agora = new Date(2026, 10, 30, 10, 0); // seg 30/11/2026 10:00
const em = (dia: number, h: number, m = 0) => new Date(2026, 11, dia, h, m); // dezembro

describe('RN01 — horário', () => {
  it('aceita um bloco válido', () => {
    expect(validarHorario(lab, em(2, 8), em(2, 10), agora)).toBeNull();
  });
  it('recusa fora do funcionamento', () => {
    expect(validarHorario(lab, em(2, 7), em(2, 8), agora)).toMatch(/funciona/);
    expect(validarHorario(lab, em(2, 22), em(2, 23), agora)).toMatch(/funciona/);
  });
  it('recusa minutos quebrados', () => {
    expect(validarHorario(lab, em(2, 8, 15), em(2, 9), agora)).toMatch(/30 minutos/);
  });
  it('recusa horário passado e fim antes do início', () => {
    expect(validarHorario(lab, new Date(2026, 10, 30, 8), new Date(2026, 10, 30, 9), agora)).toMatch(/passou/);
    expect(validarHorario(lab, em(2, 10), em(2, 9), agora)).toMatch(/depois/);
  });
  it('limita a duração', () => {
    expect(validarHorario(lab, em(2, 8), em(2, 13), agora)).toMatch(/no máximo/);
  });
});

describe('RN03 — prioridade', () => {
  it('segue a hierarquia Coordenação EAD > professor > aluno', () => {
    expect(prioridadeDe('COORDENACAO_EAD', null, agora)).toBe(3);
    expect(prioridadeDe('PROFESSOR', null, agora)).toBe(2);
    expect(prioridadeDe('ALUNO', null, agora)).toBe(1);
  });
  it('RN08 — quem faltou perde a prioridade', () => {
    expect(prioridadeDe('COORDENACAO_EAD', em(20, 0), agora)).toBe(1);
  });
  it('só vale com 48 h de antecedência', () => {
    expect(prioridadeVale(em(1, 10), agora)).toBe(false);
    expect(prioridadeVale(em(2, 10), agora)).toBe(true);
  });
});

describe('RN02/RN03 — encaixe e realocação', () => {
  const r = (id: string, vagas: number, prioridade: number, computadorId: string | null = null, minuto = 0) => ({
    id,
    vagas,
    prioridade,
    computadorId,
    criadoEm: new Date(2026, 10, 1, 8, minuto),
  });

  it('cabe sem mexer em ninguém', () => {
    expect(escolherRealocacoes({ capacidade: 20, novaVagas: 5, novaPrioridade: 1, novoComputadorId: null, podeUsarPrioridade: false, existentes: [r('a', 10, 1)] })).toEqual([]);
  });
  it('sem vaga e sem prioridade: não cabe', () => {
    expect(escolherRealocacoes({ capacidade: 20, novaVagas: 15, novaPrioridade: 1, novoComputadorId: null, podeUsarPrioridade: true, existentes: [r('a', 10, 1)] })).toBeNull();
  });
  it('prova EAD realoca primeiro quem tem menos prioridade', () => {
    const existentes = [r('prof', 10, 2), r('aluno', 1, 1, 'pc1'), r('aluno2', 1, 1, 'pc2', 5)];
    expect(escolherRealocacoes({ capacidade: 12, novaVagas: 2, novaPrioridade: 3, novoComputadorId: null, podeUsarPrioridade: true, existentes })).toEqual(['aluno2', 'aluno']);
  });
  it('não tira computador de quem tem a mesma prioridade', () => {
    expect(escolherRealocacoes({ capacidade: 20, novaVagas: 1, novaPrioridade: 1, novoComputadorId: 'pc1', podeUsarPrioridade: true, existentes: [r('a', 1, 1, 'pc1')] })).toBeNull();
  });
  it('respeita a regra das 48 h', () => {
    expect(escolherRealocacoes({ capacidade: 10, novaVagas: 5, novaPrioridade: 3, novoComputadorId: null, podeUsarPrioridade: false, existentes: [r('a', 10, 1)] })).toBeNull();
  });
});

describe('RN09 e RN06 — cancelamento e check-in', () => {
  it('cancela até 2 h antes; coordenação a qualquer hora', () => {
    expect(podeCancelar(new Date(2026, 10, 30, 13), agora, false)).toBe(true);
    expect(podeCancelar(new Date(2026, 10, 30, 11), agora, false)).toBe(false);
    expect(podeCancelar(new Date(2026, 10, 30, 11), agora, true)).toBe(true);
  });
  it('check-in de 15 min antes até 15 min depois', () => {
    const inicio = new Date(2026, 10, 30, 10, 0);
    expect(dentroDoCheckin(inicio, new Date(2026, 10, 30, 9, 50))).toBe(true);
    expect(dentroDoCheckin(inicio, new Date(2026, 10, 30, 10, 16))).toBe(false);
  });
  it('semana começa na segunda', () => {
    expect(inicioDaSemana(em(3, 15)).getDay()).toBe(1);
  });
});

describe('RN05 — distribuição do responsável', () => {
  const m = (nome: string, carga: number, ocupado = false) => ({ id: nome, nome, carga, ocupado });
  it('vai para quem tem menos atendimentos na semana', () => {
    expect(escolherResponsavel([m('Ana', 3), m('Bruno', 1), m('Carla', 2)])?.nome).toBe('Bruno');
  });
  it('pula quem já está ocupado no horário', () => {
    expect(escolherResponsavel([m('Ana', 0, true), m('Bruno', 4)])?.nome).toBe('Bruno');
  });
  it('empate: ordem alfabética', () => {
    expect(escolherResponsavel([m('Bruno', 1), m('Ana', 1)])?.nome).toBe('Ana');
  });
  it('sem monitores: ninguém', () => {
    expect(escolherResponsavel([])).toBeNull();
  });
});
