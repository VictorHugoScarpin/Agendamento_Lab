-- CreateEnum
CREATE TYPE "Perfil" AS ENUM ('ALUNO', 'ALUNO_EAD', 'PROFESSOR', 'MONITOR', 'ADMIN');

-- CreateEnum
CREATE TYPE "TipoLab" AS ENUM ('INFORMATICA', 'REDES');

-- CreateEnum
CREATE TYPE "StatusComputador" AS ENUM ('OK', 'MANUTENCAO');

-- CreateEnum
CREATE TYPE "Nivel" AS ENUM ('SUPERIOR', 'MEDIO');

-- CreateEnum
CREATE TYPE "TipoUso" AS ENUM ('INDIVIDUAL', 'GRUPO');

-- CreateEnum
CREATE TYPE "StatusReserva" AS ENUM ('PENDENTE', 'CONFIRMADA', 'REALOCADA', 'CANCELADA', 'RECUSADA', 'CONCLUIDA', 'FALTA');

-- CreateTable
CREATE TABLE "Usuario" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "ra" TEXT,
    "telefone" TEXT,
    "senhaHash" TEXT NOT NULL,
    "perfil" "Perfil" NOT NULL DEFAULT 'ALUNO',
    "semPrioridadeAte" TIMESTAMP(3),
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Usuario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Laboratorio" (
    "id" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "tipo" "TipoLab" NOT NULL,
    "bloco" TEXT,
    "abre" TEXT NOT NULL,
    "fecha" TEXT NOT NULL,
    "colunas" INTEGER NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "Laboratorio_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Computador" (
    "id" TEXT NOT NULL,
    "laboratorioId" TEXT NOT NULL,
    "numero" INTEGER NOT NULL,
    "fila" INTEGER NOT NULL,
    "coluna" INTEGER NOT NULL,
    "status" "StatusComputador" NOT NULL DEFAULT 'OK',

    CONSTRAINT "Computador_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Reserva" (
    "id" TEXT NOT NULL,
    "laboratorioId" TEXT NOT NULL,
    "solicitanteId" TEXT NOT NULL,
    "professorId" TEXT,
    "monitorId" TEXT,
    "computadorId" TEXT,
    "inicio" TIMESTAMP(3) NOT NULL,
    "fim" TIMESTAMP(3) NOT NULL,
    "nivel" "Nivel" NOT NULL,
    "tipoUso" "TipoUso" NOT NULL,
    "vagas" INTEGER NOT NULL,
    "prioridade" INTEGER NOT NULL,
    "observacoes" TEXT,
    "status" "StatusReserva" NOT NULL,
    "termoAceitoEm" TIMESTAMP(3) NOT NULL,
    "whatsappEnviadoEm" TIMESTAMP(3),
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Reserva_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Checkin" (
    "id" TEXT NOT NULL,
    "reservaId" TEXT NOT NULL,
    "monitorId" TEXT NOT NULL,
    "computadores" INTEGER[],
    "realizadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Checkin_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Vistoria" (
    "id" TEXT NOT NULL,
    "reservaId" TEXT NOT NULL,
    "monitorId" TEXT NOT NULL,
    "semProblemas" BOOLEAN NOT NULL,
    "observacoes" TEXT,
    "realizadaEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Vistoria_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Historico" (
    "id" TEXT NOT NULL,
    "reservaId" TEXT NOT NULL,
    "usuarioId" TEXT,
    "acao" TEXT NOT NULL,
    "detalhe" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Historico_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_email_key" ON "Usuario"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_ra_key" ON "Usuario"("ra");

-- CreateIndex
CREATE UNIQUE INDEX "Laboratorio_codigo_key" ON "Laboratorio"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "Computador_laboratorioId_numero_key" ON "Computador"("laboratorioId", "numero");

-- CreateIndex
CREATE INDEX "Reserva_laboratorioId_inicio_idx" ON "Reserva"("laboratorioId", "inicio");

-- CreateIndex
CREATE INDEX "Reserva_solicitanteId_inicio_idx" ON "Reserva"("solicitanteId", "inicio");

-- CreateIndex
CREATE UNIQUE INDEX "Checkin_reservaId_key" ON "Checkin"("reservaId");

-- CreateIndex
CREATE UNIQUE INDEX "Vistoria_reservaId_key" ON "Vistoria"("reservaId");

-- CreateIndex
CREATE INDEX "Historico_reservaId_idx" ON "Historico"("reservaId");

-- AddForeignKey
ALTER TABLE "Computador" ADD CONSTRAINT "Computador_laboratorioId_fkey" FOREIGN KEY ("laboratorioId") REFERENCES "Laboratorio"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Reserva" ADD CONSTRAINT "Reserva_laboratorioId_fkey" FOREIGN KEY ("laboratorioId") REFERENCES "Laboratorio"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Reserva" ADD CONSTRAINT "Reserva_solicitanteId_fkey" FOREIGN KEY ("solicitanteId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Reserva" ADD CONSTRAINT "Reserva_professorId_fkey" FOREIGN KEY ("professorId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Reserva" ADD CONSTRAINT "Reserva_monitorId_fkey" FOREIGN KEY ("monitorId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Reserva" ADD CONSTRAINT "Reserva_computadorId_fkey" FOREIGN KEY ("computadorId") REFERENCES "Computador"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Checkin" ADD CONSTRAINT "Checkin_reservaId_fkey" FOREIGN KEY ("reservaId") REFERENCES "Reserva"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Checkin" ADD CONSTRAINT "Checkin_monitorId_fkey" FOREIGN KEY ("monitorId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Vistoria" ADD CONSTRAINT "Vistoria_reservaId_fkey" FOREIGN KEY ("reservaId") REFERENCES "Reserva"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Vistoria" ADD CONSTRAINT "Vistoria_monitorId_fkey" FOREIGN KEY ("monitorId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Historico" ADD CONSTRAINT "Historico_reservaId_fkey" FOREIGN KEY ("reservaId") REFERENCES "Reserva"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Historico" ADD CONSTRAINT "Historico_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;
