import { Controller, Get, Injectable, Module, Query } from '@nestjs/common';
import { StatusReserva } from '@prisma/client';
import { Perfis } from '../common/decorators';
import { intervaloDoDia } from '../laboratorios/laboratorios.service';
import { PrismaService } from '../prisma/prisma.service';
import { hmParaMin, horasEntre } from '../reservas/regras';

const USADAS: StatusReserva[] = ['CONFIRMADA', 'CONCLUIDA', 'FALTA'];

/** Painel da coordenação: ocupação, faltas, cancelamentos e horários de pico. */
@Injectable()
export class RelatoriosService {
  constructor(private readonly prisma: PrismaService) {}

  async resumo(de?: string, ate?: string) {
    const hoje = new Date();
    const padraoDe = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - 29);
    const [ini] = intervaloDoDia(de ?? padraoDe.toLocaleDateString('sv-SE'));
    const [, fim] = intervaloDoDia(ate);
    const dias = Math.max(1, Math.round((fim.getTime() - ini.getTime()) / 86_400_000));

    const [labs, reservas] = await Promise.all([
      this.prisma.laboratorio.findMany({ where: { ativo: true }, include: { computadores: true }, orderBy: { codigo: 'asc' } }),
      this.prisma.reserva.findMany({
        where: { inicio: { gte: ini, lt: fim } },
        include: { solicitante: { select: { id: true, nome: true, ra: true } } },
      }),
    ]);

    const porStatus = Object.fromEntries(Object.values(StatusReserva).map((s) => [s, 0])) as Record<StatusReserva, number>;
    reservas.forEach((r) => porStatus[r.status]++);

    const porLaboratorio = labs.map((lab) => {
      const capacidade = lab.computadores.filter((c) => c.status === 'OK').length;
      const horasAbertas = (hmParaMin(lab.fecha) - hmParaMin(lab.abre)) / 60;
      const usadas = reservas.filter((r) => r.laboratorioId === lab.id && USADAS.includes(r.status));
      const computadorHora = usadas.reduce((s, r) => s + horasEntre(r.inicio, r.fim) * r.vagas, 0);
      return {
        id: lab.id,
        codigo: lab.codigo,
        nome: lab.nome,
        reservas: usadas.length,
        horasReservadas: Math.round(usadas.reduce((s, r) => s + horasEntre(r.inicio, r.fim), 0) * 10) / 10,
        ocupacao: capacidade ? Math.round((computadorHora / (capacidade * horasAbertas * dias)) * 1000) / 10 : 0,
        emManutencao: lab.computadores.length - capacidade,
      };
    });

    const porHora = Array.from({ length: 16 }, (_, i) => ({ hora: 7 + i, reservas: 0 }));
    reservas
      .filter((r) => USADAS.includes(r.status))
      .forEach((r) => {
        const item = porHora.find((h) => h.hora === r.inicio.getHours());
        if (item) item.reservas++;
      });

    const faltas = new Map<string, { nome: string; ra: string | null; faltas: number }>();
    reservas
      .filter((r) => r.status === 'FALTA')
      .forEach((r) => {
        const atual = faltas.get(r.solicitante.id) ?? { nome: r.solicitante.nome, ra: r.solicitante.ra, faltas: 0 };
        atual.faltas++;
        faltas.set(r.solicitante.id, atual);
      });

    return {
      periodo: { de: ini, ate: new Date(fim.getTime() - 1), dias },
      total: reservas.length,
      porStatus,
      porLaboratorio,
      porHora,
      maisFaltas: [...faltas.values()].sort((a, b) => b.faltas - a.faltas).slice(0, 5),
    };
  }
}

@Perfis('ADMIN')
@Controller('relatorios')
export class RelatoriosController {
  constructor(private readonly relatorios: RelatoriosService) {}

  @Get('resumo')
  resumo(@Query('de') de?: string, @Query('ate') ate?: string) {
    return this.relatorios.resumo(de, ate);
  }
}

@Module({
  controllers: [RelatoriosController],
  providers: [RelatoriosService],
})
export class RelatoriosModule {}
