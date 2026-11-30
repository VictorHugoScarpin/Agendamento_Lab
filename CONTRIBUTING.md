# Como contribuir

## Branches

- `main` — versão estável (deploy).
- `develop` — integração das funcionalidades.
- `feature/<assunto>` — uma branch por tarefa, criada a partir de `develop`.

## Commits (Conventional Commits)

```
feat(reservas): adiciona preferência EAD
fix(web): corrige horário no calendário
docs: atualiza regras de negócio
chore(infra): ajusta pipeline de CI
test(regras): cobre cancelamento com 2 h
```

## Pull requests

1. Abra o PR para `develop` usando o modelo.
2. Pelo menos uma pessoa revisa em até 24 h.
3. O CI precisa passar (build e testes).
4. Quem abriu faz o merge depois da aprovação.

## Definição de Pronto

- Código revisado em PR e CI verde.
- Regra de negócio coberta por teste quando fizer sentido.
- Funcionando em homologação.
- Aceito pelo PO na review.
