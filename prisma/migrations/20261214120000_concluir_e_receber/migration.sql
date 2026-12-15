-- Concluir e receber: a entrada passa a saber de qual atendimento veio.
--
-- Aditiva: a coluna nasce nula, então nenhuma entrada existente muda. O índice
-- único impede receber o mesmo atendimento duas vezes, e `SET NULL` faz o
-- dinheiro sobreviver à exclusão do agendamento.

-- AlterTable
ALTER TABLE "Entrada" ADD COLUMN     "agendamentoId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Entrada_agendamentoId_key" ON "Entrada"("agendamentoId");

-- AddForeignKey
ALTER TABLE "Entrada" ADD CONSTRAINT "Entrada_agendamentoId_fkey" FOREIGN KEY ("agendamentoId") REFERENCES "Agendamento"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- "Em atendimento" sai do vocabulário: o formulário nunca o ofereceu, e a
-- Agenda agora deriva "em atendimento" do relógio. O que estava gravado assim
-- volta a ser o que era antes de começar.
UPDATE "Agendamento" SET "status" = 'Confirmado' WHERE "status" = 'Em atendimento';
