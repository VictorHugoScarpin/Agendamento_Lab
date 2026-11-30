import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { StatusComputador } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { hmParaMin, minutosDoDia } from '../reservas/regras';

/** "2026-11-30" -> [00:00 do dia, 00:00 do dia seguinte] no fuso do servidor. */
export function intervaloDoDia(data?: string): [Date, Date] {
  const base = data ? new Date(`${data}T00:00:00`) : new Date();
  if (isNaN(base.getTime())) throw new BadRequestException('Data inválida. Use o formato AAAA-MM-DD.');
  const ini = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  const fim = new Date(ini);
  fim.setDate(fim.getDate() + 1);
  return [ini, fim];
}

@Injectable()
export class LaboratoriosService {
  constructor(private readonly prisma: PrismaService) {}

  /** Laboratórios com a situação deste momento (vagas e computadores em uso). */
  async listar() {
    const agora = new Date();
    const labs = await this.prisma.laboratorio.findMany({
      where: { ativo: true },
      include: { computadores: { orderBy: { numero: 'asc' }, select: { id: true, numero: true, fila: true, coluna: true, orientacao: true, bancada: true, status: true } } },
      orderBy: { codigo: 'asc' },
    });
    const emAndamento = await this.prisma.reserva.findMany({
      where: { status: { in: ['CONFIRMADA', 'CONCLUIDA'] }, inicio: { lte: agora }, fim: { gt: agora } },
      include: { computador: { select: { numero: true } }, checkin: { select: { computadores: true } } },
    });

    return labs.map((lab) => {
      const doLab = emAndamento.filter((r) => r.laboratorioId === lab.id);
      const emUso = new Set<number>();
      for (const r of doLab) {
        if (r.computador) emUso.add(r.computador.numero);
        r.checkin?.computadores.forEach((n) => emUso.add(n));
      }
      const minAgora = minutosDoDia(agora);
      return {
        ...lab,
        agora: {
          aberto: minAgora >= hmParaMin(lab.abre) && minAgora < hmParaMin(lab.fecha),
          vagasEmUso: doLab.reduce((s, r) => s + r.vagas, 0),
          computadoresEmUso: [...emUso].sort((a, b) => a - b),
          capacidade: lab.computadores.filter((c) => c.status === 'OK').length,
        },
      };
    });
  }

  /** Agenda do dia de um laboratório (sem dados pessoais além do primeiro nome). */
  async agenda(id: string, data?: string) {
    const lab = await this.prisma.laboratorio.findUnique({ where: { id }, select: { id: true, codigo: true, nome: true, abre: true, fecha: true } });
    if (!lab) throw new NotFoundException('Laboratório não encontrado.');
    const [ini, fim] = intervaloDoDia(data);
    const reservas = await this.prisma.reserva.findMany({
      where: { laboratorioId: id, inicio: { gte: ini, lt: fim }, status: { in: ['PENDENTE', 'CONFIRMADA', 'CONCLUIDA', 'FALTA'] } },
      include: {
        computador: { select: { id: true, numero: true } },
        solicitante: { select: { nome: true, perfil: true } },
        checkin: { select: { computadores: true } },
      },
      orderBy: { inicio: 'asc' },
    });
    return {
      laboratorio: lab,
      reservas: reservas.map((r) => ({
        id: r.id,
        inicio: r.inicio,
        fim: r.fim,
        vagas: r.vagas,
        tipoUso: r.tipoUso,
        nivel: r.nivel,
        status: r.status,
        computador: r.computador,
        computadoresCheckin: r.checkin?.computadores ?? [],
        solicitante: { nome: r.solicitante.nome.split(' ')[0], perfil: r.solicitante.perfil },
      })),
    };
  }

  async alterarComputador(id: string, status: StatusComputador) {
    const pc = await this.prisma.computador.findUnique({ where: { id } });
    if (!pc) throw new NotFoundException('Computador não encontrado.');
    return this.prisma.computador.update({ where: { id }, data: { status } });
  }

  /** RN06 — "quem usou o computador X?": reservas individuais dele e check-ins que o incluíram. */
  async usoDoComputador(id: string, data?: string) {
    const pc = await this.prisma.computador.findUnique({ where: { id }, include: { laboratorio: { select: { nome: true } } } });
    if (!pc) throw new NotFoundException('Computador não encontrado.');
    const [ini, fim] = intervaloDoDia(data);
    const reservas = await this.prisma.reserva.findMany({
      where: {
        laboratorioId: pc.laboratorioId,
        inicio: { gte: ini, lt: fim },
        OR: [{ computadorId: pc.id }, { checkin: { computadores: { has: pc.numero } } }],
      },
      include: {
        solicitante: { select: { nome: true, ra: true, perfil: true } },
        monitor: { select: { nome: true } },
        professor: { select: { nome: true } },
        checkin: { include: { monitor: { select: { nome: true } } } },
        vistoria: true,
      },
      orderBy: { inicio: 'asc' },
    });
    return { computador: { id: pc.id, numero: pc.numero, laboratorio: pc.laboratorio.nome }, reservas };
  }
}
