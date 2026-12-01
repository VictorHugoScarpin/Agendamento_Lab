# SGL — Sistema de Gerenciamento de Laboratórios

Agendamento dos laboratórios de **Informática** e de **Redes** da FAP: consulta de ocupação em tempo real,
reserva por computador num mapa igual à sala, aprovação pelo técnico responsável (distribuído automaticamente), prioridade para as provas do EAD, check-in, vistoria e relatórios para a coordenação.

## Acesse

- **Sistema:** https://agendamento-lab-kappa.vercel.app
- **API (documentação):** https://agendamento-lab-api.vercel.app/docs

Cada push na branch `main` publica o site e a API automaticamente na Vercel.

## Equipe

| Integrante | Papel | Responsável por |
|---|---|---|
| Adrian | Infraestrutura | Docker, CI, deploy (Vercel/Supabase), notificações |
| Denne | Scrum Master | Processo, documentação das sprints, padrões de contribuição |
| Kayky | Front-end | Telas e componentes em Next.js |
| Renan | Back-end | API NestJS: autenticação, reservas, regras e tarefas automáticas |
| Victor | Desenvolvimento | Banco (Prisma), laboratórios, monitoria, relatórios, testes, integração do front |
| Luidy | Product Owner | Regras de negócio, backlog e textos do sistema |

## Tecnologias

- **Site:** Next.js 15 (React 19, TypeScript)
- **API:** NestJS 11 (TypeScript), JWT, Swagger em `/docs`
- **Banco:** PostgreSQL no Supabase, via Prisma ORM
- **Deploy:** Vercel (site e API), Supabase (banco)

## Estrutura

```
api/        API NestJS + Prisma (schema, migrations, seed)
web/        Site Next.js
docs/       Produto, processo, sprints e deploy
```

## Como rodar

Veja [docs/deploy.md](docs/deploy.md). Usuários de teste estão descritos em `api/prisma/seed.ts`.

## Documentação

- [Regras de negócio](docs/produto/regras-de-negocio.md)
- [Backlog](docs/produto/backlog.md)
- [Processo de trabalho](docs/processo/scrum.md)
- [Como contribuir](CONTRIBUTING.md)
