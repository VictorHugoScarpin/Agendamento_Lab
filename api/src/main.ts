// Horários dos laboratórios são no fuso de Brasília.
process.env.TZ = process.env.TZ || 'America/Sao_Paulo';

import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { configurar } from './configurar';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  configurar(app);

  const porta = Number(process.env.PORT ?? 3333);
  await app.listen(porta);
  console.log(`SGL API rodando na porta ${porta}`);
}

bootstrap();
