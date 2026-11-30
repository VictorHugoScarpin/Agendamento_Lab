import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { NotificacoesService } from '../notificacoes/notificacoes.service';
import { PrismaService } from '../prisma/prisma.service';
import { REGRAS } from '../reservas/regras';

const MIN = 60_000;
const HORA = 3_600_000;

/** Tarefas automáticas: faltas (RN08), pedidos expirados e autorização pelo WhatsApp (RN05). */
@Injectable()
export class JobsService {
  private readonly log = new Logger('Jobs');

  constructor(
    private readonly prisma: PrismaService,
    private readonly notificacoes: NotificacoesService,
  ) {}

  @Cron(CronExpression.EVERY_5_MINUTES)
  async executarTudo() {
    const faltas = await this.registrarFaltas();
    const expiradas = await this.expirarPendentes();
    const whatsapp = await this.pedirAutorizacao();
    if (faltas || expiradas || whatsapp) this.log.log(`faltas=${faltas} expiradas=${expiradas} whatsapp=${whatsapp}`);
    return { faltas, expiradas, whatsapp };
  }

  /** RN08 — confirmada sem check-in após a tolerância vira falta e o usuário perde a prioridade por 30 dias. */
  async registrarFaltas(agora = new Date()) {
    const limite = new Date(agora.getTime() - REGRAS.TOLERANCIA_CHECKIN_MIN * MIN);
    const semCheckin = await this.prisma.reserva.findMany({
      where: { status: 'CONFIRMADA', inicio: { lt: limite }, checkin: null },
      include: { solicitante: true },
    });
    const suspensaoAte = new Date(agora.getTime() + REGRAS.SUSPENSAO_FALTA_DIAS * 24 * HORA);
    for (const r of semCheckin) {
      await this.prisma.$transaction([
        this.prisma.reserva.update({ where: { id: r.id }, data: { status: 'FALTA' } }),
        this.prisma.usuario.update({ where: { id: r.solicitanteId }, data: { semPrioridadeAte: suspensaoAte } }),
        this.prisma.historico.create({
          data: { reservaId: r.id, acao: 'FALTA', detalhe: `Sem check-in em ${REGRAS.TOLERANCIA_CHECKIN_MIN} min. Prioridade suspensa por ${REGRAS.SUSPENSAO_FALTA_DIAS} dias.` },
        }),
      ]);
      await this.notificacoes.email(
        r.solicitante.email,
        'Falta registrada',
        `Sua reserva não teve check-in e foi registrada como falta. Você fica sem prioridade nas reservas por ${REGRAS.SUSPENSAO_FALTA_DIAS} dias.`,
      );
    }
    return semCheckin.length;
  }

  /** Pedidos que chegaram ao horário sem aprovação. */
  async expirarPendentes(agora = new Date()) {
    const vencidas = await this.prisma.reserva.findMany({ where: { status: 'PENDENTE', inicio: { lte: agora } }, select: { id: true } });
    for (const r of vencidas) {
      await this.prisma.$transaction([
        this.prisma.reserva.update({ where: { id: r.id }, data: { status: 'RECUSADA' } }),
        this.prisma.historico.create({ data: { reservaId: r.id, acao: 'RECUSADA', detalhe: 'Expirou sem aprovação de monitor.' } }),
      ]);
    }
    return vencidas.length;
  }

  /** RN05 — sem aprovação até 24 h antes: WhatsApp para o técnico responsável (e para a coordenação) pedindo a autorização. */
  async pedirAutorizacao(agora = new Date()) {
    const ate = new Date(agora.getTime() + REGRAS.WHATSAPP_ANTECEDENCIA_HORAS * HORA);
    const pendentes = await this.prisma.reserva.findMany({
      where: { status: 'PENDENTE', whatsappEnviadoEm: null, inicio: { gt: agora, lte: ate } },
      include: { solicitante: true, monitor: true, laboratorio: true, computador: true },
    });
    const coordenacao = await this.prisma.usuario.findMany({ where: { perfil: 'ADMIN', telefone: { not: null } } });
    let enviados = 0;
    for (const r of pendentes) {
      const quando = r.inicio.toLocaleString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
      const texto =
        `SGL · Pedido de autorização\n${r.solicitante.nome} (RA ${r.solicitante.ra ?? '-'}) quer usar o ${r.laboratorio.nome}` +
        `${r.computador ? `, computador ${r.computador.numero}` : ''}, em ${quando}. Técnico responsável: ${r.monitor?.nome ?? 'nenhum técnico'}. ` +
        'Aprove ou recuse no Painel do técnico.';
      let ok = await this.notificacoes.whatsapp(r.monitor?.telefone, texto);
      for (const c of coordenacao) ok = (await this.notificacoes.whatsapp(c.telefone, texto)) || ok;
      await this.prisma.reserva.update({ where: { id: r.id }, data: { whatsappEnviadoEm: agora } });
      await this.prisma.historico.create({
        data: { reservaId: r.id, acao: 'WHATSAPP', detalhe: ok ? 'Pedido de autorização enviado ao técnico e à coordenação.' : 'Técnico e coordenação sem WhatsApp cadastrado.' },
      });
      if (ok) enviados++;
    }
    return enviados;
  }
}
