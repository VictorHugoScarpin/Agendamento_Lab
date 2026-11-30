/**
 * Dados iniciais: os dois laboratórios com a planta real, seus computadores e usuários de teste.
 * Rode com: npm run db:seed (pode rodar de novo: atualiza a planta sem apagar reservas).
 *
 * Contas de demonstração (todas com a senha SENHA_DEMO abaixo — troque antes de usar com alunos reais).
 * O domínio .test é reservado para testes: nenhum e-mail é entregue de verdade.
 *   coordenacao@sgl.test  Coordenação (administrador)
 *   professor@sgl.test    Professor
 *   aluno@sgl.test        Aluno do Ensino Superior (RA 2024001)
 *   medio@sgl.test        Aluno do Ensino Médio (RA 2025001)
 *   ead@sgl.test          Coordenação EAD (agenda os dias de prova)
 *   monitor@sgl.test      Monitor (RA 2023101)
 *   monitor2@sgl.test     Monitor (RA 2023102)
 */
import { Orientacao, Perfil, PrismaClient, TipoLab } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

process.env.TZ = process.env.TZ || 'America/Sao_Paulo';
const prisma = new PrismaClient();
const SENHA_DEMO = 'Lab@2026';

type Pc = { numero: number; fila: number; coluna: number; orientacao: Orientacao; bancada: string };

/**
 * Informática: ilhas de 3 computadores, uma fila de ilhas à esquerda e outra à direita,
 * corredor no meio até o fundo e quadro na frente. 5 fileiras × 2 ilhas × 3 = 30 PCs.
 * Grade: colunas 1-3 (ilha esquerda) · 4 (corredor) · 5-7 (ilha direita).
 */
function plantaInformatica(): Pc[] {
  const pcs: Pc[] = [];
  let numero = 1;
  for (let fila = 1; fila <= 5; fila++) {
    for (const [lado, colunas] of [['E', [1, 2, 3]], ['D', [5, 6, 7]]] as const) {
      const ilha = (fila - 1) * 2 + (lado === 'E' ? 1 : 2);
      for (const coluna of colunas) pcs.push({ numero: numero++, fila, coluna, orientacao: 'NORTE', bancada: `Ilha ${ilha}` });
    }
  }
  return pcs;
}

/**
 * Redes: uma bancada em cada parede (alunos de frente para a parede) e duas ilhas no centro,
 * uma de frente para a outra. Os alunos olham para o lado para ver o quadro. 4 bancadas × 5 = 20 PCs.
 * Grade: coluna 1 (parede esq.) · 2 (passagem) · 3-4 (ilhas centrais) · 5 (passagem) · 6 (parede dir.).
 */
function plantaRedes(): Pc[] {
  const bancadas: { coluna: number; orientacao: Orientacao; nome: string }[] = [
    { coluna: 1, orientacao: 'OESTE', nome: 'Bancada da parede esquerda' },
    { coluna: 3, orientacao: 'LESTE', nome: 'Ilha central A' },
    { coluna: 4, orientacao: 'OESTE', nome: 'Ilha central B' },
    { coluna: 6, orientacao: 'LESTE', nome: 'Bancada da parede direita' },
  ];
  const pcs: Pc[] = [];
  let numero = 1;
  for (const b of bancadas) {
    for (let fila = 1; fila <= 5; fila++) pcs.push({ numero: numero++, fila, coluna: b.coluna, orientacao: b.orientacao, bancada: b.nome });
  }
  return pcs;
}

const labs = [
  {
    codigo: 'LAB-INF',
    nome: 'Laboratório de Informática',
    tipo: TipoLab.INFORMATICA,
    bloco: 'Bloco B · Sala 12',
    colunas: 7,
    planta: { colunas: '1fr 1fr 1fr 0.9fr 1fr 1fr 1fr', linhas: 5, gapLinhas: 14 },
    pcs: plantaInformatica(),
  },
  {
    codigo: 'LAB-RED',
    nome: 'Laboratório de Redes',
    tipo: TipoLab.REDES,
    bloco: 'Bloco B · Sala 14',
    colunas: 6,
    planta: { colunas: '1fr 1.1fr 1fr 1fr 1.1fr 1fr', linhas: 5, gapLinhas: 0 },
    pcs: plantaRedes(),
  },
];

const usuarios: { nome: string; email: string; ra?: string; perfil: Perfil; telefone?: string }[] = [
  { nome: 'Coordenação dos Laboratórios', email: 'coordenacao@sgl.test', perfil: Perfil.ADMIN, telefone: '5543999990000' },
  { nome: 'Carlos Menezes', email: 'professor@sgl.test', perfil: Perfil.PROFESSOR },
  { nome: 'Victor Souza', email: 'aluno@sgl.test', ra: '2024001', perfil: Perfil.ALUNO },
  { nome: 'Lucas Andrade', email: 'medio@sgl.test', ra: '2025001', perfil: Perfil.ALUNO_MEDIO },
  { nome: 'Coordenação EAD', email: 'ead@sgl.test', perfil: Perfil.COORDENACAO_EAD },
  { nome: 'Ana Ribeiro', email: 'monitor@sgl.test', ra: '2023101', perfil: Perfil.MONITOR, telefone: '5543999990001' },
  { nome: 'Bruno Lima', email: 'monitor2@sgl.test', ra: '2023102', perfil: Perfil.MONITOR, telefone: '5543999990002' },
];

async function main() {
  for (const { pcs, ...l } of labs) {
    const lab = await prisma.laboratorio.upsert({
      where: { codigo: l.codigo },
      update: { nome: l.nome, bloco: l.bloco, colunas: l.colunas, planta: l.planta },
      create: { ...l, abre: '07:30', fecha: '22:30' },
    });
    for (const pc of pcs) {
      const posicao = { fila: pc.fila, coluna: pc.coluna, orientacao: pc.orientacao, bancada: pc.bancada };
      await prisma.computador.upsert({
        where: { laboratorioId_numero: { laboratorioId: lab.id, numero: pc.numero } },
        update: posicao,
        create: { laboratorioId: lab.id, numero: pc.numero, ...posicao },
      });
    }
  }

  const senhaHash = await bcrypt.hash(SENHA_DEMO, 10);
  for (const u of usuarios) {
    const existente = await prisma.usuario.findFirst({ where: { OR: [{ email: u.email }, ...(u.ra ? [{ ra: u.ra }] : [])] } });
    if (existente) await prisma.usuario.update({ where: { id: existente.id }, data: { ra: null, telefone: null, ...u, senhaHash } });
    else await prisma.usuario.create({ data: { ...u, senhaHash } });
  }

  console.log(`Seed concluído: ${labs.length} laboratórios e ${usuarios.length} contas de demonstração.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
