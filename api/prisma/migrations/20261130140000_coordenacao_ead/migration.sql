-- O EAD deixa de ser um tipo de aluno: o perfil passa a ser a Coordenação do EAD,
-- que agenda os laboratórios nos dias de prova. Alunos EAD entram como aluno do Superior ou do Médio.
ALTER TYPE "Perfil" RENAME VALUE 'ALUNO_EAD' TO 'COORDENACAO_EAD';
