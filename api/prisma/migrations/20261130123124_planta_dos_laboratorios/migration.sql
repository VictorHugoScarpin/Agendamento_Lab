-- CreateEnum
CREATE TYPE "Orientacao" AS ENUM ('NORTE', 'SUL', 'LESTE', 'OESTE');

-- AlterTable
ALTER TABLE "Computador" ADD COLUMN     "bancada" TEXT,
ADD COLUMN     "orientacao" "Orientacao" NOT NULL DEFAULT 'NORTE';

-- AlterTable
ALTER TABLE "Laboratorio" ADD COLUMN     "planta" JSONB;
