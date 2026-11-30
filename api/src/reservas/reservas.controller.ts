import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { Perfis, UsuarioAtual, UsuarioLogado } from '../common/decorators';
import { AprovarDto, CriarReservaDto, MotivoDto } from './reservas.dto';
import { ReservasService } from './reservas.service';

@Controller('reservas')
export class ReservasController {
  constructor(private readonly reservas: ReservasService) {}

  @Post()
  criar(@UsuarioAtual() u: UsuarioLogado, @Body() dto: CriarReservaDto) {
    return this.reservas.criar(u, dto);
  }

  @Get('minhas')
  minhas(@UsuarioAtual() u: UsuarioLogado) {
    return this.reservas.minhas(u);
  }

  @Perfis('MONITOR', 'ADMIN')
  @Get('pendentes')
  pendentes(@UsuarioAtual() u: UsuarioLogado) {
    return this.reservas.pendentesComResponsaveis(u);
  }

  @Patch(':id/cancelar')
  cancelar(@UsuarioAtual() u: UsuarioLogado, @Param('id') id: string, @Body() dto: MotivoDto) {
    return this.reservas.cancelar(u, id, dto.motivo);
  }

  @Perfis('MONITOR', 'ADMIN')
  @Patch(':id/aprovar')
  aprovar(@UsuarioAtual() u: UsuarioLogado, @Param('id') id: string, @Body() dto: AprovarDto) {
    return this.reservas.aprovar(u, id, dto.responsavelId);
  }

  @Perfis('MONITOR', 'ADMIN')
  @Patch(':id/recusar')
  recusar(@UsuarioAtual() u: UsuarioLogado, @Param('id') id: string, @Body() dto: MotivoDto) {
    return this.reservas.recusar(u, id, dto.motivo);
  }

  @Get(':id/historico')
  historico(@UsuarioAtual() u: UsuarioLogado, @Param('id') id: string) {
    return this.reservas.historico(u, id);
  }
}
