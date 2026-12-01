// Entrada da API na Vercel (função serverless). Localmente continua sendo o main.ts.
process.env.TZ = process.env.TZ || 'America/Sao_Paulo';

import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ExpressAdapter } from '@nestjs/platform-express';
import express from 'express';
import type { IncomingMessage, ServerResponse } from 'http';
import { AppModule } from './app.module';
import { configurar } from './configurar';

let servidor: Promise<express.Express> | null = null;

async function criar() {
  const app = express();
  const nest = await NestFactory.create(AppModule, new ExpressAdapter(app), { logger: ['error', 'warn'] });
  configurar(nest);
  await nest.init();
  return app;
}

/** A Vercel chama esta função a cada requisição; a aplicação Nest é criada uma vez e reaproveitada. */
export default async function handler(req: IncomingMessage, res: ServerResponse) {
  servidor ??= criar();
  const app = await servidor;
  app(req as express.Request, res as express.Response);
}
