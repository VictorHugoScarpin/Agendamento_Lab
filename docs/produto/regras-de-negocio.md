# Regras de negócio

Responsável: Luidy (Product Owner). Os números abaixo estão implementados em `api/src/reservas/regras.ts`.

## Perfis

| Perfil | Quem é | Pode |
|---|---|---|
| Aluno do Ensino Superior | aluno da graduação (presencial ou EAD) | pedido individual (um computador) |
| Aluno do Ensino Médio | aluno do colégio | pedido individual (um computador); o técnico responsável fica com ele |
| Coordenação EAD | coordenação do ensino a distância | reserva em grupo nos dias de prova do EAD; maior prioridade |
| Professor | docente | reserva em grupo; responsável por turmas de Ensino Médio |
| Técnico (perfil MONITOR) | técnico do laboratório | aprova os pedidos atribuídos a ele, acompanha o aluno, faz check-in e vistoria |
| Coordenação | administrador dos laboratórios | acompanha todos os pedidos, pode trocar o técnico e aprovar; relatórios, perfis e manutenção de computadores |

## Laboratórios

- Laboratório de Informática (LAB-INF) — 30 computadores.
- Laboratório de Redes (LAB-RED) — 20 computadores.
- Funcionamento: 07:30 às 22:30. Uso exclusivo de aulas e atividades de tecnologia.

## Regras

| Código | Regra | Detalhe |
|---|---|---|
| RN01 | Agendamento | Laboratório, data, horário em blocos de 30 min, nível (Superior/Médio), tipo de uso (individual/grupo) e observações. Máx. 4 h por reserva e 60 dias de antecedência. |
| RN02 | Vagas e computadores | Grupo informa quantas vagas; individual escolhe o computador no mapa. Não pode passar da capacidade (computadores sem manutenção). |
| RN03 | Prioridade | Coordenação EAD (provas) e coordenação = 3, professor = 2, demais = 1. Em conflito, reservas de prioridade menor são realocadas — só se o novo pedido for para daqui a mais de 48 h. Quem perde é avisado por e-mail. |
| RN04 | Ensino Médio | Nunca sozinho: o aluno do Médio envia pedido individual e o técnico responsável fica com ele; turmas do Médio são reservadas em grupo pelo professor. |
| RN05 | Uso individual | O aluno **não escolhe** quem o acompanha. O pedido é atribuído automaticamente a um técnico, dividindo por igual (menos atendimentos na semana e livre em outra sala no horário; empate pelo nome). **Esse técnico aprova ou recusa**; a coordenação vê tudo e pode trocar o técnico. Sem aprovação até 24 h antes → WhatsApp para o técnico e a coordenação. No horário sem aprovação → recusada. |
| RN06 | Check-in e vistoria | Monitor faz check-in de 15 min antes a 15 min depois do início, marcando os computadores. Depois faz a vistoria (com ou sem problema). Quem reservou + monitor ficam registrados por computador. |
| RN07 | Termo de responsabilidade | Aceite obrigatório em toda reserva (data/hora gravada). |
| RN08 | Faltas | Sem check-in até 15 min após o início → falta; o usuário fica 30 dias com prioridade 1. |
| RN09 | Cancelamento e limite | Solicitante cancela até 2 h antes; depois, só a coordenação. Alunos: máx. 6 h por semana. |

## Status da reserva

`PENDENTE → CONFIRMADA → CONCLUIDA`
Saídas: `CANCELADA`, `RECUSADA`, `REALOCADA`, `FALTA`.
