/**
 * Regras de uso exibidas na página "Regras de uso" e no termo de responsabilidade.
 * Mantido pelo PO — os números precisam bater com api/src/reservas/regras.ts.
 */
export const REGRAS_DE_USO: { codigo: string; titulo: string; texto: string }[] = [
  {
    codigo: 'RN01',
    titulo: 'Como reservar',
    texto:
      'Escolha o laboratório (Informática ou Redes), a data e o horário em blocos de 30 minutos, dentro do horário de funcionamento. Cada reserva pode ter até 4 horas e ser feita com até 60 dias de antecedência. Os laboratórios são de uso exclusivo das aulas e atividades de tecnologia.',
  },
  {
    codigo: 'RN02',
    titulo: 'Vagas e computadores',
    texto:
      'Professores, a coordenação do EAD (nos dias de prova) e a coordenação reservam em grupo, informando quantos computadores precisam. No uso individual, cada aluno faz o próprio pedido e escolhe o computador no mapa. Alunos do EAD fazem o pedido como alunos do Ensino Superior.',
  },
  {
    codigo: 'RN03',
    titulo: 'Prioridade',
    texto:
      'Quando dois pedidos disputam o mesmo horário, vale a hierarquia: provas do EAD (agendadas pela coordenação do EAD) primeiro, depois professores, depois os pedidos dos alunos. A prioridade só desloca reservas marcadas para daqui a mais de 48 horas, e quem perder o horário é avisado.',
  },
  {
    codigo: 'RN04',
    titulo: 'Ensino Médio',
    texto: 'Alunos do Ensino Médio nunca ficam sozinhos no laboratório: o pedido vai para um técnico, que aprova e fica com o aluno. Turmas do Ensino Médio são reservadas pelo professor, que é o responsável.',
  },
  {
    codigo: 'RN05',
    titulo: 'Uso individual e técnico responsável',
    texto:
      'No uso individual você só escolhe o computador. O pedido vai automaticamente para um técnico, dividindo os atendimentos por igual entre eles, e esse técnico aprova e fica responsável. A coordenação acompanha e pode trocar o técnico. Se o pedido não for aprovado até 24 horas antes, o técnico e a coordenação recebem um aviso pelo WhatsApp.',
  },
  {
    codigo: 'RN06',
    titulo: 'Check-in e vistoria',
    texto:
      'No horário da reserva, o técnico faz o check-in e registra quais computadores estão em uso. Ao final, o laboratório passa por vistoria. Quem reservou e o técnico ficam registrados como responsáveis.',
  },
  {
    codigo: 'RN07',
    titulo: 'Termo de responsabilidade',
    texto: 'Toda reserva exige o aceite do termo de responsabilidade sobre os equipamentos e materiais do laboratório.',
  },
  {
    codigo: 'RN08',
    titulo: 'Faltas',
    texto:
      'Se o check-in não for feito em até 15 minutos depois do início, a reserva conta como falta e você fica 30 dias sem prioridade.',
  },
  {
    codigo: 'RN09',
    titulo: 'Cancelamento e limite semanal',
    texto:
      'Você pode cancelar até 2 horas antes do início; depois disso, só a coordenação. Cada aluno pode reservar no máximo 6 horas por semana.',
  },
];

export const TERMO_DE_RESPONSABILIDADE = [
  'Declaro que vou usar os equipamentos do laboratório apenas para atividades acadêmicas de tecnologia.',
  'Me comprometo a zelar por computadores, periféricos, cabos e demais materiais, e a deixar o espaço organizado.',
  'Estou ciente de que fico registrado como responsável pelos equipamentos usados no período da reserva e de que danos causados por mau uso podem ser cobrados.',
  'Não vou instalar programas, alterar configurações ou desconectar equipamentos sem autorização do professor ou do técnico.',
];
