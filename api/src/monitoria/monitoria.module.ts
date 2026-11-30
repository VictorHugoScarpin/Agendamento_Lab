import { BadRequestException, Body, Controller, Get, Injectable, Module, NotFoundException, Param, Post, Query } from '@nestjs/common';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsBoolean, IsInt, IsOptional, IsString, MaxLength } from 'class-validator';
import { Perfis, UsuarioAtual, UsuarioLogado } from '../common/decorators';
import { intervaloDoDia } from '../laboratorios/laboratorios.service';
import { PrismaService } from '../prisma/prisma.service';
import { INCLUIR_RESERVA } from '../reservas/reservas.service';
import { REGRAS, dentroDoCheckin } from '../reservas/regras';

class CheckinDto {
  /** Números dos computadores em uso. Na reserva individual pode ficar vazio (usa o computador reservado). */
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(200)
  @IsInt({ each: true })
  computadores?: number[];
}

class VistoriaDto {
  @IsBoolean()
  semProblemas!: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  observacoes?: string;
}

/** RN06 — check-in pelo monitor, registro das máquinas e vistoria ao final. */
@Injectable()
export class MonitoriaService {
  constructor(private readonly prisma: PrismaService) {}

  doDia(data?: string) {
    const [ini, fim] = intervaloDoDia(data);
    return this.prisma.reserva.findMany({
      where: { inicio: { gte: ini, lt: fim }, status: { in: ['CONFIRMADA', 'CONCLUIDA', 'FALTA'] } },
      include: INCLUIR_RESERVA,
      orderBy: { inicio: 'asc' },
    });
  }

  async checkin(u: UsuarioLogado, reservaId: string, dto: CheckinDto) {
    const r = await this.prisma.reserva.findUnique({
      where: { id: reservaId },
      include: { checkin: true, computador: true, laboratorio: { include: { computadores: true } } },
    });
    if (!r) throw new NotFoundException('Reserva não encontrada.');
    if (r.status !== 'CONFIRMADA') throw new BadRequestException('Só reservas confirmadas recebem check-in.');
    if (r.checkin) throw new BadRequestException('O check-in desta reserva já foi feito.');
    if (!dentroDoCheckin(r.inicio, new Date())) {
      throw new BadRequestException(`O check-in vai de ${REGRAS.TOLERANCIA_CHECKIN_MIN} min antes até ${REGRAS.TOLERANCIA_CHECKIN_MIN} min depois do início.`);
    }

    let computadores = dto.computadores ?? (r.computador ? [r.computador.numero] : []);
    computadores = [...new Set(computadores)].sort((a, b) => a - b);
    if (!computadores.length) throw new BadRequestException('Marque os computadores em uso.');
    const existentes = new Set(r.laboratorio.computadores.map((c) => c.numero));
    const invalido = computadores.find((n) => !existentes.has(n));
    if (invalido !== undefined) throw new BadRequestException(`O computador ${invalido} não existe neste laboratório.`);
    if (computadores.length > r.vagas) throw new BadRequestException(`Esta reserva tem ${r.vagas} vaga(s); marque no máximo ${r.vagas} computador(es).`);

    await this.prisma.$transaction([
      this.prisma.checkin.create({ data: { reservaId, monitorId: u.id, computadores } }),
      this.prisma.historico.create({ data: { reservaId, usuarioId: u.id, acao: 'CHECKIN', detalhe: `Computadores: ${computadores.join(', ')}` } }),
    ]);
    return this.prisma.reserva.findUnique({ where: { id: reservaId }, include: INCLUIR_RESERVA });
  }

  async vistoria(u: UsuarioLogado, reservaId: string, dto: VistoriaDto) {
    const r = await this.prisma.reserva.findUnique({ where: { id: reservaId }, include: { checkin: true, vistoria: true } });
    if (!r) throw new NotFoundException('Reserva não encontrada.');
    if (!r.checkin) throw new BadRequestException('Faça o check-in antes da vistoria.');
    if (r.vistoria) throw new BadRequestException('A vistoria desta reserva já foi feita.');
    if (!dto.semProblemas && !dto.observacoes?.trim()) throw new BadRequestException('Descreva o problema encontrado.');

    await this.prisma.$transaction([
      this.prisma.vistoria.create({ data: { reservaId, monitorId: u.id, semProblemas: dto.semProblemas, observacoes: dto.observacoes?.trim() || null } }),
      this.prisma.reserva.update({ where: { id: reservaId }, data: { status: 'CONCLUIDA' } }),
      this.prisma.historico.create({
        data: { reservaId, usuarioId: u.id, acao: 'VISTORIA', detalhe: dto.semProblemas ? 'Sem problemas.' : dto.observacoes },
      }),
    ]);
    return this.prisma.reserva.findUnique({ where: { id: reservaId }, include: INCLUIR_RESERVA });
  }
}

@Perfis('MONITOR', 'ADMIN')
@Controller('monitoria')
export class MonitoriaController {
  constructor(private readonly monitoria: MonitoriaService) {}

  @Get('dia')
  doDia(@Query('data') data?: string) {
    return this.monitoria.doDia(data);
  }

  @Post('reservas/:id/checkin')
  checkin(@UsuarioAtual() u: UsuarioLogado, @Param('id') id: string, @Body() dto: CheckinDto) {
    return this.monitoria.checkin(u, id, dto);
  }

  @Post('reservas/:id/vistoria')
  vistoria(@UsuarioAtual() u: UsuarioLogado, @Param('id') id: string, @Body() dto: VistoriaDto) {
    return this.monitoria.vistoria(u, id, dto);
  }
}

@Module({
  controllers: [MonitoriaController],
  providers: [MonitoriaService],
})
export class MonitoriaModule {}
