"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "../lib/prisma";
import { requireUser } from "../server/usuario";
import { DadoInvalido, comResultado, dia, dinheiro, hora, servicoDoUsuario, texto } from "../server/escrita";

// As três regras destas ações estão comentadas em `gastos.js`.

// `servicoId` é resolvido à parte porque exige o banco: ver `servicoDoUsuario`.
const campos = (a) => ({
  cliente: texto(a.cliente, "Nome da cliente"),
  data: dia(a.data),
  hora: hora(a.hora),
  duracao: texto(a.duracao, "Duração"),
  status: texto(a.status, "Status"),
  valor: dinheiro(a.valor, "Valor do serviço"),
});

export async function criarAgendamento(agendamento) {
  return comResultado(async () => {
    const usuario = await requireUser();
    const servicoId = await servicoDoUsuario(prisma, agendamento.servicoId, usuario.id);
    const criado = await prisma.agendamento.create({
      data: { ...campos(agendamento), servicoId, userId: usuario.id, ...(agendamento.id ? { id: agendamento.id } : {}) },
    });
    // Desfazer de uma exclusão: o `SET NULL` soltou a entrada que recebia
    // este atendimento; religa, se ela ainda existe, é dela e está solta.
    if (agendamento.entradaId) {
      await prisma.entrada.updateMany({
        where: { id: agendamento.entradaId, userId: usuario.id, agendamentoId: null },
        data: { agendamentoId: criado.id },
      });
    }
    revalidatePath("/app");
    return { id: criado.id };
  });
}

export async function atualizarAgendamento(id, agendamento) {
  return comResultado(async () => {
    const usuario = await requireUser();
    const servicoId = await servicoDoUsuario(prisma, agendamento.servicoId, usuario.id);
    const { count } = await prisma.agendamento.updateMany({
      where: { id, userId: usuario.id },
      data: { ...campos(agendamento), servicoId },
    });
    if (!count) return { erro: "Agendamento não encontrado." };
    revalidatePath("/app");
    return { id };
  });
}

export async function excluirAgendamento(id) {
  return comResultado(async () => {
    const usuario = await requireUser();
    const { count } = await prisma.agendamento.deleteMany({ where: { id, userId: usuario.id } });
    if (!count) return { erro: "Agendamento não encontrado." };
    revalidatePath("/app");
    return { id };
  });
}

/**
 * Concluir e receber: grava a entrada e marca o atendimento como Concluído,
 * **juntos** — numa transação, para nunca sobrar um sem o outro.
 *
 * - A entrada leva a **data do atendimento**, não a de hoje: concluir na
 *   terça o de segunda põe o dinheiro na segunda.
 * - Cliente vem do agendamento; serviço, valor e forma de pagamento vêm do
 *   formulário (ela pode ter cobrado diferente do previsto).
 * - Um atendimento se recebe uma vez: o `@unique` de `agendamentoId`
 *   garante no banco, e a checagem antes dá a mensagem certa.
 *
 * Devolve o status anterior e o id da entrada, que é o que o desfazer precisa.
 */
export async function concluirAgendamento(id, recebimento) {
  return comResultado(async () => {
    const usuario = await requireUser();
    const valor = dinheiro(recebimento.valor, "Valor recebido");
    const metodo = texto(recebimento.metodo, "Forma de pagamento");
    const servicoId = await servicoDoUsuario(prisma, recebimento.servicoId, usuario.id);

    const resultado = await prisma.$transaction(async (tx) => {
      const ag = await tx.agendamento.findFirst({
        where: { id, userId: usuario.id },
        include: { entrada: { select: { id: true } } },
      });
      if (!ag) throw new DadoInvalido("Agendamento não encontrado.");
      if (ag.entrada) throw new DadoInvalido("Este atendimento já foi recebido.");

      const entrada = await tx.entrada.create({
        data: { userId: usuario.id, cliente: ag.cliente, servicoId, metodo, valor, data: ag.data, agendamentoId: ag.id },
      });
      await tx.agendamento.update({ where: { id: ag.id }, data: { status: "Concluído" } });
      return { id: ag.id, entradaId: entrada.id, statusAnterior: ag.status };
    });

    revalidatePath("/app");
    return resultado;
  });
}

/**
 * Inverso exato do `concluirAgendamento`: apaga a entrada que ele criou e
 * devolve o status de antes. O agendamento mantém o id.
 */
export async function desfazerConclusao(id, { entradaId, statusAnterior }) {
  return comResultado(async () => {
    const usuario = await requireUser();
    const status = texto(statusAnterior, "Status");
    const [, { count }] = await prisma.$transaction([
      prisma.entrada.deleteMany({ where: { id: entradaId, userId: usuario.id, agendamentoId: id } }),
      prisma.agendamento.updateMany({ where: { id, userId: usuario.id }, data: { status } }),
    ]);
    // Com um id de outra conta, os dois `where` não casam e nada muda; sem
    // esta checagem a resposta ainda seria de sucesso.
    if (!count) return { erro: "Agendamento não encontrado." };
    revalidatePath("/app");
    return { id };
  });
}
