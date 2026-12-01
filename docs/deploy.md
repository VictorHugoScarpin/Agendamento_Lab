# Deploy do SGL

| Parte | Onde | Pasta |
|---|---|---|
| Banco de dados | Supabase (PostgreSQL) | `api/prisma` |
| API (NestJS) | Vercel (projeto `sgl-api`, função serverless) | `api/` |
| Site (Next.js) | Vercel (projeto `sgl-web`) | `web/` |

## 1. Banco no Supabase

1. Crie um projeto em supabase.com (região South America — São Paulo).
2. Botão **Connect** → aba **ORMs** → **Prisma**: copie `DATABASE_URL` (porta 6543, com `?pgbouncer=true`) e `DIRECT_URL` (porta 5432).
3. Em `api/`, crie o `.env` a partir do `.env.example`, cole as duas linhas e rode:

```bash
npm install
npm run db:publicar   # cria as tabelas, os laboratórios, os computadores e as contas de demonstração
```

## 2. API na Vercel

1. Vercel → **Add New → Project** → importe o repositório.
2. **Root Directory:** `api`. Framework: *Other* (o `api/vercel.json` já configura tudo).
3. Variáveis de ambiente:
   - `DATABASE_URL`, `DIRECT_URL` (do Supabase)
   - `JWT_SECRET` (texto longo e aleatório)
   - `CRON_SECRET` (outro texto aleatório — a Vercel usa para chamar `/jobs/cron` uma vez por dia)
   - `WEB_URL` (endereço do site, ex.: `https://sgl-web.vercel.app`)
4. Deploy. Teste `https://SUA-API.vercel.app/` → `{"ok":true}`. Documentação em `/docs`.

As migrations rodam sozinhas a cada deploy (`prisma migrate deploy` no build).

> No plano gratuito o cron da Vercel roda 1 vez por dia. Para as faltas e os avisos de WhatsApp rodarem a cada 5 minutos,
> cadastre no cron-job.org: `POST https://SUA-API.vercel.app/jobs/executar` com o cabeçalho `x-cron-secret: <CRON_SECRET>`.

## 3. Site na Vercel

1. **Add New → Project** → o mesmo repositório.
2. **Root Directory:** `web`. Framework: Next.js.
3. Variável: `NEXT_PUBLIC_API_URL = https://SUA-API.vercel.app`.
4. Deploy. Depois confira se o `WEB_URL` da API tem o endereço final do site (e faça *Redeploy* da API se mudou).

## Alternativa: API no Render

O `render.yaml` na raiz continua funcionando, caso prefiram um servidor sempre ligado.

## Rodando tudo localmente

```bash
docker compose up -d                       # banco local
cd api && cp .env.example .env             # ajuste para o banco local
npm install && npx prisma migrate dev && npm run db:seed && npm run dev
cd ../web && cp .env.example .env.local && npm install && npm run dev
```

Site em http://localhost:3000 · API em http://localhost:3333.
