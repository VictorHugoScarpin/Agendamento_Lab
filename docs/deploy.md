# Deploy do SGL

| Parte | Onde | Pasta |
|---|---|---|
| Banco de dados | Supabase (PostgreSQL) | `api/prisma` |
| API (NestJS) | Render (plano gratuito) | `api/` |
| Site (Next.js) | Vercel | `web/` |

## 1. Banco no Supabase

1. Crie um projeto em supabase.com (região São Paulo).
2. Em **Project Settings → Database → Connection string**, copie:
   - **Transaction pooler** (porta 6543) → `DATABASE_URL`, adicionando `?pgbouncer=true` no final;
   - **Session pooler** (porta 5432) → `DIRECT_URL`.
3. Na sua máquina, dentro de `api/`, crie o `.env` a partir do `.env.example` e rode:

```bash
npm install
npx prisma migrate deploy   # cria as tabelas
npm run db:seed             # laboratórios, computadores e usuários de teste
```

## 2. API no Render

1. New → **Blueprint** → escolha o repositório (o Render lê o `render.yaml`).
2. Preencha as variáveis pedidas: `DATABASE_URL`, `DIRECT_URL` e `WEB_URL` (endereço do site na Vercel, ex.: `https://sgl-fap.vercel.app`).
3. Depois do deploy, teste `https://SUA-API.onrender.com/` → deve responder `{"ok":true}`. A documentação fica em `/docs`.

> No plano gratuito a API "dorme" sem uso. Para as tarefas automáticas (faltas e WhatsApp) rodarem mesmo assim,
> cadastre no cron-job.org uma chamada a cada 5 minutos:
> `POST https://SUA-API.onrender.com/jobs/executar` com o cabeçalho `x-cron-secret: <CRON_SECRET>`.

## 3. Site na Vercel

1. Add New → Project → importe o repositório.
2. **Root Directory:** `web`. Framework: Next.js (detecta sozinho).
3. Variável de ambiente: `NEXT_PUBLIC_API_URL = https://SUA-API.onrender.com`.
4. Deploy. Depois volte ao Render e confira se o `WEB_URL` tem o endereço final da Vercel.

## 4. Opcionais

- **E-mail:** crie uma chave no Resend e preencha `RESEND_API_KEY` e `EMAIL_REMETENTE`.
- **WhatsApp:** API Cloud da Meta → `WHATSAPP_TOKEN` e `WHATSAPP_PHONE_ID`. O monitor precisa ter o WhatsApp cadastrado.
- **Cloudflare:** se usarem domínio próprio, aponte o DNS para a Vercel e ative o proxy/HTTPS.

## Rodando tudo localmente

```bash
docker compose up -d                       # banco local
cd api && cp .env.example .env             # ajuste para o banco local
npm install && npx prisma migrate dev && npm run db:seed && npm run dev
cd ../web && cp .env.example .env.local && npm install && npm run dev
```

Site em http://localhost:3000 · API em http://localhost:3333.
