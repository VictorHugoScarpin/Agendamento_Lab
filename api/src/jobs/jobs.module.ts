import { Controller, Get, Headers, HttpCode, Module, Post, UnauthorizedException } from '@nestjs/common';
import { Public } from '../common/decorators';
import { JobsService } from './jobs.service';

/**
 * Permite disparar as tarefas por um cron externo (ex.: cron-job.org ou Vercel Cron),
 * útil quando a API dorme no plano gratuito. Envie o cabeçalho x-cron-secret.
 */
@Controller('jobs')
export class JobsController {
  constructor(private readonly jobs: JobsService) {}

  @Public()
  @Post('executar')
  @HttpCode(200)
  executar(@Headers('x-cron-secret') segredo?: string) {
    if (!process.env.CRON_SECRET || segredo !== process.env.CRON_SECRET) throw new UnauthorizedException();
    return this.jobs.executarTudo();
  }

  /** Chamado pelo Cron da Vercel (vercel.json), que envia "Authorization: Bearer <CRON_SECRET>". */
  @Public()
  @Get('cron')
  cron(@Headers('authorization') autorizacao?: string) {
    if (!process.env.CRON_SECRET || autorizacao !== `Bearer ${process.env.CRON_SECRET}`) throw new UnauthorizedException();
    return this.jobs.executarTudo();
  }
}

@Module({
  controllers: [JobsController],
  providers: [JobsService],
})
export class JobsModule {}
