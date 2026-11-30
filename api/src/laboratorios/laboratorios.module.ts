import { Body, Controller, Get, Module, Param, Patch, Query } from '@nestjs/common';
import { StatusComputador } from '@prisma/client';
import { IsEnum } from 'class-validator';
import { Perfis, Public } from '../common/decorators';
import { LaboratoriosService } from './laboratorios.service';

class StatusComputadorDto {
  @IsEnum(StatusComputador)
  status!: StatusComputador;
}

@Controller('laboratorios')
export class LaboratoriosController {
  constructor(private readonly labs: LaboratoriosService) {}

  /** Público: a tela de login mostra a ocupação ao vivo (sem dados pessoais). */
  @Public()
  @Get()
  listar() {
    return this.labs.listar();
  }

  @Get(':id/agenda')
  agenda(@Param('id') id: string, @Query('data') data?: string) {
    return this.labs.agenda(id, data);
  }

  @Perfis('MONITOR', 'ADMIN')
  @Get('computadores/:id/uso')
  uso(@Param('id') id: string, @Query('data') data?: string) {
    return this.labs.usoDoComputador(id, data);
  }

  @Perfis('ADMIN')
  @Patch('computadores/:id')
  alterarComputador(@Param('id') id: string, @Body() dto: StatusComputadorDto) {
    return this.labs.alterarComputador(id, dto.status);
  }
}

@Module({
  controllers: [LaboratoriosController],
  providers: [LaboratoriosService],
  exports: [LaboratoriosService],
})
export class LaboratoriosModule {}
