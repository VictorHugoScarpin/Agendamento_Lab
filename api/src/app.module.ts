import { Controller, Get, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ScheduleModule } from '@nestjs/schedule';
import { AuthModule } from './auth/auth.module';
import { JwtAuthGuard } from './common/jwt-auth.guard';
import { Public } from './common/decorators';
import { PerfisGuard } from './common/perfis.guard';
import { JobsModule } from './jobs/jobs.module';
import { LaboratoriosModule } from './laboratorios/laboratorios.module';
import { MonitoriaModule } from './monitoria/monitoria.module';
import { NotificacoesModule } from './notificacoes/notificacoes.module';
import { PrismaModule } from './prisma/prisma.module';
import { RelatoriosModule } from './relatorios/relatorios.module';
import { ReservasModule } from './reservas/reservas.module';
import { UsuariosModule } from './usuarios/usuarios.module';

@Controller()
class SaudeController {
  @Public()
  @Get()
  saude() {
    return { ok: true, servico: 'sgl-api' };
  }
}

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ScheduleModule.forRoot(),
    PrismaModule,
    NotificacoesModule,
    AuthModule,
    UsuariosModule,
    LaboratoriosModule,
    ReservasModule,
    MonitoriaModule,
    RelatoriosModule,
    JobsModule,
  ],
  controllers: [SaudeController],
  providers: [
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: PerfisGuard },
  ],
})
export class AppModule {}
