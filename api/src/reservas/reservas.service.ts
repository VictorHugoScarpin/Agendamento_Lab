import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, StatusReserva } from '@prisma/client';
import { UsuarioLogado } from '../common/decorators';
import { NotificacoesService } from '../notificacoes/notificacoes.service';
import { PrismaService } from '../prisma/prisma.service';
import { CriarReservaDto } from './reservas.dto';
import {
  CandidatoResponsavel,
  REGRAS,
  ROTULO_PERFIL,
  escolherResponsavel,
  STATUS_ATIVOS,
  escolherRealocacoes,
  horasEntre,
  inicioDaSemana,
  podeCancelar,
  prioridadeDe,
  prioridadeVale,
  validarHorario,
} from './regras';

export const INCLUIR_RESERVA = {
  laboratorio: { select: { id: true, codigo: true, nome: true } },
  computador: { select: { id: true, numero: true } },
  solicitante: { select: { id: true, nome: true, perfil: true, ra: true } },
  professor: { select: { id: true, nome: true } },
  monitor: { select: { id: true, nome: true } },
  checkin: true,
  vistoria: true,
} satisfies Prisma.ReservaInclude;

const fmt = (d: Date) =>
  d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

@Injectable()
export class ReservasService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificacoes: NotificacoesService,
  ) {}

  async criar(u: UsuarioLogado, dto: CriarReservaDto) {
    const agora = new Date();
    const lab = await this.prisma.laboratorio.findUnique({ where: { id: dto.laboratorioId }, include: { computadores: true } });
    if (!lab || !lab.ativo) throw new NotFoundException('Laboratório não encontrado.');

    const inicio = new Date(dto.inicio);
    const fim = new Date(dto.fim);
    const erroHorario = validarHorario(lab, inicio, fim, agora);
    if (erroHorario) throw new BadRequestException(erroHorario);

    // RN02 — quem pode reservar em grupo
    const podeGrupo = u.perfil === 'COORDENACAO_EAD' || u.perfil === 'PROFESSOR' || u.perfil === 'ADMIN';
    if (dto.tipoUso === 'GRUPO' && !podeGrupo) {
      throw new ForbiddenException('Reservas em grupo são feitas por professores, pela coordenação do EAD ou pela coordenação. Faça um pedido individual.');
    }

    if (u.perfil === 'COORDENACAO_EAD' && dto.tipoUso !== 'GRUPO') {
      throw new BadRequestException('A coordenação do EAD reserva o laboratório em grupo, informando quantas vagas a prova precisa.');
    }

    // RN04 — Ensino Médio sempre acompanhado.
    // Aluno do Médio envia pedido individual e a coordenação define o responsável que fica com ele no laboratório;
    // turmas do Médio são reservadas em grupo pelo professor, que é o responsável.
    const alunoMedio = u.perfil === 'ALUNO_MEDIO';
    if (alunoMedio && (dto.nivel !== 'MEDIO' || dto.tipoUso !== 'INDIVIDUAL')) {
      throw new BadRequestException('Alunos do Ensino Médio fazem pedidos individuais no nível Ensino Médio.');
    }
    if (dto.nivel === 'MEDIO' && dto.tipoUso === 'INDIVIDUAL' && !alunoMedio) {
      throw new BadRequestException('Turmas de Ensino Médio usam reserva em grupo.');
    }
    let professorId: string | null = null;
    if (dto.nivel === 'MEDIO' && dto.tipoUso === 'GRUPO') {
      professorId = dto.professorId ?? (u.perfil === 'PROFESSOR' ? u.id : null);
      if (!professorId) throw new BadRequestException('Reservas de Ensino Médio precisam de um professor responsável.');
      const professor = await this.prisma.usuario.findUnique({ where: { id: professorId } });
      if (!professor || professor.perfil !== 'PROFESSOR') throw new BadRequestException('O responsável escolhido não é professor.');
    }

    const disponiveis = lab.computadores.filter((c) => c.status === 'OK');
    let vagas = 1;
    let computadorId: string | null = null;
    let monitorId: string | null = null;
    let status: StatusReserva = 'CONFIRMADA';

    if (dto.tipoUso === 'INDIVIDUAL') {
      // RN02 — cada aluno escolhe o seu computador
      const pc = disponiveis.find((c) => c.id === dto.computadorId);
      if (!pc) throw new BadRequestException('Escolha um computador disponível no mapa.');
      computadorId = pc.id;

      // RN05 — o aluno não escolhe o responsável: o pedido vai para um técnico, distribuído por igual,
      // e esse técnico aprova (a coordenação pode trocar). Até lá o pedido fica pendente.
      const sugerido = escolherResponsavel(await this.candidatosResponsavel(lab.id, inicio, fim, u.id));
      monitorId = sugerido?.id ?? null;
      status = 'PENDENTE';
    } else {
      vagas = dto.vagas ?? 0;
      if (vagas < 1 || vagas > disponiveis.length) {
        throw new BadRequestException(`Informe entre 1 e ${disponiveis.length} vagas.`);
      }
    }

    // RN09 — limite semanal para alunos
    if (u.perfil === 'ALUNO' || u.perfil === 'ALUNO_MEDIO') {
      const semana = inicioDaSemana(inicio);
      const fimSemana = new Date(semana.getTime() + 7 * 24 * 3_600_000);
      const daSemana = await this.prisma.reserva.findMany({
        where: { solicitanteId: u.id, status: { in: [...STATUS_ATIVOS, 'CONCLUIDA'] }, inicio: { gte: semana, lt: fimSemana } },
        select: { inicio: true, fim: true },
      });
      const jaReservadas = daSemana.reduce((s, r) => s + horasEntre(r.inicio, r.fim), 0);
      if (jaReservadas + horasEntre(inicio, fim) > REGRAS.LIMITE_SEMANAL_HORAS) {
        throw new BadRequestException(
          `Limite de ${REGRAS.LIMITE_SEMANAL_HORAS} h por semana. Você já tem ${jaReservadas.toLocaleString('pt-BR')} h reservadas nesta semana.`,
        );
      }
    }

    const sobrepostas = await this.prisma.reserva.findMany({
      where: { laboratorioId: lab.id, status: { in: STATUS_ATIVOS }, inicio: { lt: fim }, fim: { gt: inicio } },
      include: { solicitante: true },
    });
    if (sobrepostas.some((r) => r.solicitanteId === u.id)) {
      throw new ConflictException('Você já tem uma reserva neste laboratório nesse horário.');
    }

    // RN03 — prioridade
    const prioridade = prioridadeDe(u.perfil, u.semPrioridadeAte, agora);
    const realocar = escolherRealocacoes({
      capacidade: disponiveis.length,
      novaVagas: vagas,
      novaPrioridade: prioridade,
      novoComputadorId: computadorId,
      podeUsarPrioridade: prioridadeVale(inicio, agora),
      existentes: sobrepostas,
    });
    if (realocar === null) {
      const pcOcupado = computadorId && sobrepostas.some((r) => r.computadorId === computadorId);
      throw new ConflictException(pcOcupado ? 'Esse computador já está reservado nesse horário.' : 'Não há vagas suficientes nesse horário.');
    }

    const nova = await this.prisma.$transaction(async (tx) => {
      for (const id of realocar) {
        await tx.reserva.update({ where: { id }, data: { status: 'REALOCADA' } });
        await tx.historico.create({
          data: { reservaId: id, usuarioId: u.id, acao: 'REALOCADA', detalhe: `Horário cedido por prioridade (${ROTULO_PERFIL[u.perfil]}).` },
        });
      }
      const reserva = await tx.reserva.create({
        data: {
          laboratorioId: lab.id,
          solicitanteId: u.id,
          professorId,
          monitorId,
          computadorId,
          inicio,
          fim,
          nivel: dto.nivel,
          tipoUso: dto.tipoUso,
          vagas,
          prioridade,
          observacoes: dto.observacoes?.trim() || null,
          status,
          termoAceitoEm: agora,
        },
        include: INCLUIR_RESERVA,
      });
      await tx.historico.create({
        data: { reservaId: reserva.id, usuarioId: u.id, acao: 'CRIADA', detalhe: status === 'PENDENTE' ? 'Aguardando aprovação do técnico responsável.' : null },
      });
      return reserva;
    });

    for (const r of sobrepostas.filter((s) => realocar.includes(s.id))) {
      await this.notificacoes.email(
        r.solicitante.email,
        'Sua reserva foi realocada',
        `Sua reserva no ${lab.nome} em ${fmt(r.inicio)} precisou ser liberada para uma reserva com prioridade (${ROTULO_PERFIL[u.perfil]}). Faça uma nova reserva em outro horário.`,
      );
    }
    if (status === 'CONFIRMADA') {
      await this.notificacoes.email(u.email, 'Reserva confirmada', `${lab.nome} · ${fmt(inicio)} até ${fmt(fim)}.`);
    }
    if (status === 'PENDENTE' && nova.monitor) {
      const tecnico = await this.prisma.usuario.findUnique({ where: { id: nova.monitor.id }, select: { email: true } });
      if (tecnico) await this.notificacoes.email(tecnico.email, 'Novo pedido para você aprovar', `${u.nome} · ${lab.nome} · ${fmt(inicio)}. Aprove no Painel do técnico.`);
    }
    return nova;
  }

  minhas(u: UsuarioLogado) {
    return this.prisma.reserva.findMany({
      where: { OR: [{ solicitanteId: u.id }, { professorId: u.id }] },
      include: INCLUIR_RESERVA,
      orderBy: { inicio: 'desc' },
      take: 200,
    });
  }

  async cancelar(u: UsuarioLogado, id: string, motivo?: string) {
    const r = await this.buscar(id);
    const ehCoordenacao = u.perfil === 'ADMIN';
    if (r.solicitanteId !== u.id && !ehCoordenacao) throw new ForbiddenException('Só quem fez a reserva pode cancelar.');
    if (!STATUS_ATIVOS.includes(r.status)) throw new BadRequestException('Essa reserva não pode mais ser cancelada.');
    if (!podeCancelar(r.inicio, new Date(), ehCoordenacao)) {
      throw new BadRequestException(`O cancelamento só pode ser feito até ${REGRAS.CANCELAMENTO_MIN_HORAS} h antes. Fale com a coordenação.`);
    }
    return this.mudarStatus(r.id, 'CANCELADA', u.id, motivo);
  }

  /** Monitores com a carga da semana e se estão ocupados em outra sala no horário (para a distribuição por igual). */
  async candidatosResponsavel(laboratorioId: string, inicio: Date, fim: Date, ignorarUsuarioId?: string): Promise<CandidatoResponsavel[]> {
    const semana = inicioDaSemana(inicio);
    const fimSemana = new Date(semana.getTime() + 7 * 24 * 3_600_000);
    const monitores = await this.prisma.usuario.findMany({ where: { perfil: 'MONITOR' }, select: { id: true, nome: true } });
    const atribuidas = await this.prisma.reserva.findMany({
      where: { monitorId: { not: null }, status: { in: [...STATUS_ATIVOS, 'CONCLUIDA'] }, inicio: { gte: semana, lt: fimSemana } },
      select: { monitorId: true, laboratorioId: true, inicio: true, fim: true },
    });
    return monitores
      .filter((m) => m.id !== ignorarUsuarioId)
      .map((m) => {
        const dele = atribuidas.filter((r) => r.monitorId === m.id);
        return { id: m.id, nome: m.nome, carga: dele.length, // no mesmo laboratório ele acompanha mais de um aluno; ocupado = em outra sala no mesmo horário
        ocupado: dele.some((r) => r.laboratorioId !== laboratorioId && r.inicio < fim && r.fim > inicio) };
      });
  }

  /**
   * Pedidos pendentes. O técnico vê só os atribuídos a ele; a coordenação vê todos,
   * com a lista de técnicos possíveis (carga e disponibilidade) para trocar se precisar.
   */
  async pendentesComResponsaveis(u: UsuarioLogado) {
    const lista = await this.pendentes(u.perfil === 'MONITOR' ? u.id : undefined);
    if (u.perfil === 'MONITOR') return lista.map((r) => ({ ...r, candidatos: [] }));
    return Promise.all(lista.map(async (r) => ({ ...r, candidatos: await this.candidatosResponsavel(r.laboratorioId, r.inicio, r.fim, r.solicitanteId) })));
  }

  pendentes(tecnicoId?: string) {
    return this.prisma.reserva.findMany({
      where: { status: 'PENDENTE', inicio: { gt: new Date() }, ...(tecnicoId ? { monitorId: tecnicoId } : {}) },
      include: INCLUIR_RESERVA,
      orderBy: { inicio: 'asc' },
    });
  }

  /** Técnico só decide os pedidos atribuídos a ele; a coordenação decide qualquer um. */
  private garantirQuemDecide(u: UsuarioLogado, r: { monitorId: string | null }) {
    if (u.perfil === 'ADMIN') return;
    if (u.perfil === 'MONITOR' && r.monitorId === u.id) return;
    throw new ForbiddenException('Este pedido está com outro técnico. Fale com a coordenação para trocar.');
  }

  /** RN05 — o técnico responsável aprova; a coordenação também pode aprovar e trocar o técnico. */
  async aprovar(u: UsuarioLogado, id: string, responsavelId?: string) {
    const r = await this.buscar(id);
    if (r.status !== 'PENDENTE') throw new BadRequestException('Essa reserva não está aguardando aprovação.');
    this.garantirQuemDecide(u, r);
    if (u.perfil !== 'ADMIN' && responsavelId && responsavelId !== r.monitorId) {
      throw new ForbiddenException('Só a coordenação pode trocar o técnico responsável.');
    }
    const monitorId = responsavelId ?? r.monitorId;
    if (!monitorId) throw new BadRequestException('Escolha o técnico que vai acompanhar o aluno.');
    const monitor = await this.prisma.usuario.findUnique({ where: { id: monitorId } });
    if (!monitor || monitor.perfil !== 'MONITOR') throw new BadRequestException('O responsável precisa ser um técnico.');
    if (monitor.id === r.solicitanteId) throw new BadRequestException('O responsável não pode ser o próprio solicitante.');

    const atualizada = await this.prisma.reserva.update({
      where: { id },
      data: { status: 'CONFIRMADA', monitorId },
      include: INCLUIR_RESERVA,
    });
    const trocado = monitorId !== r.monitorId ? ' (trocado pela coordenação)' : '';
    await this.prisma.historico.create({ data: { reservaId: id, usuarioId: u.id, acao: 'APROVADA', detalhe: 'Responsável: ' + monitor.nome + trocado + '.' } });
    if (monitor.id !== u.id) {
      await this.notificacoes.email(
        monitor.email,
        'Você é o técnico responsável por um atendimento',
        atualizada.laboratorio.nome + ' · ' + fmt(r.inicio) + ' · ' + atualizada.solicitante.nome + '.',
      );
    }
    await this.notificacoes.email(
      await this.emailDe(r.solicitanteId),
      'Reserva aprovada',
      `${atualizada.laboratorio.nome} · ${fmt(r.inicio)}. Técnico responsável: ${atualizada.monitor?.nome ?? '-'}.`,
    );
    return atualizada;
  }

  async recusar(u: UsuarioLogado, id: string, motivo?: string) {
    const r = await this.buscar(id);
    if (r.status !== 'PENDENTE') throw new BadRequestException('Essa reserva não está aguardando aprovação.');
    this.garantirQuemDecide(u, r);
    const atualizada = await this.mudarStatus(id, 'RECUSADA', u.id, motivo);
    await this.notificacoes.email(await this.emailDe(r.solicitanteId), 'Reserva recusada', motivo ?? 'Sua solicitação não foi aprovada.');
    return atualizada;
  }

  async historico(u: UsuarioLogado, id: string) {
    const r = await this.buscar(id);
    const podeVer = r.solicitanteId === u.id || r.professorId === u.id || u.perfil === 'MONITOR' || u.perfil === 'ADMIN';
    if (!podeVer) throw new ForbiddenException();
    return this.prisma.historico.findMany({
      where: { reservaId: id },
      include: { usuario: { select: { nome: true, perfil: true } } },
      orderBy: { criadoEm: 'asc' },
    });
  }

  private async buscar(id: string) {
    const r = await this.prisma.reserva.findUnique({ where: { id } });
    if (!r) throw new NotFoundException('Reserva não encontrada.');
    return r;
  }

  private async emailDe(usuarioId: string) {
    const u = await this.prisma.usuario.findUnique({ where: { id: usuarioId }, select: { email: true } });
    return u?.email ?? '';
  }

  private async mudarStatus(id: string, status: StatusReserva, usuarioId: string, detalhe?: string) {
    const r = await this.prisma.reserva.update({ where: { id }, data: { status }, include: INCLUIR_RESERVA });
    await this.prisma.historico.create({ data: { reservaId: id, usuarioId, acao: status, detalhe: detalhe?.trim() || null } });
    return r;
  }
}
