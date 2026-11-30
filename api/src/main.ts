// Horários dos laboratórios são no fuso de Brasília.
process.env.TZ = process.env.TZ || 'America/Sao_Paulo';

import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  const origens = (process.env.WEB_URL ?? 'http://localhost:3000').split(',').map((o) => o.trim());
  app.enableCors({ origin: origens });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

  const swagger = new DocumentBuilder().setTitle('SGL API').setVersion('1.0').addBearerAuth().build();
  SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, swagger));

  const porta = Number(process.env.PORT ?? 3333);
  await app.listen(porta);
  console.log(`SGL API rodando na porta ${porta}`);
}

bootstrap();
