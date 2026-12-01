import { INestApplication, ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

/** Configuração comum ao servidor local (main.ts) e à Vercel (vercel.ts). */
export function configurar(app: INestApplication) {
  const origens = (process.env.WEB_URL ?? 'http://localhost:3000').split(',').map((o) => o.trim().replace(/\/$/, ''));
  app.enableCors({ origin: origens });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

  const swagger = new DocumentBuilder().setTitle('SGL API').setVersion('1.0').addBearerAuth().build();
  // Na Vercel, os arquivos visuais do Swagger (pasta swagger-ui-dist) vão junto com a função — ver includeFiles no vercel.json.
  SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, swagger), { customSiteTitle: 'SGL API — documentação' });
}
