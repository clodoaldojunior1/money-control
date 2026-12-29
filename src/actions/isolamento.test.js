import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Isolamento entre contas: a conta A tenta mexer nos registros da conta B por
 * cada Server Action, usando os ids de B. Tudo tem que voltar "não
 * encontrado" e B tem que ficar exatamente como estava.
 *
 * É o pré-requisito do cadastro público (PLANO-CICD, etapa 2). Precisa de um
 * banco de verdade, porque o que se testa é o `where` chegando no Postgres:
 *
 *     TEST_DATABASE_URL=<url de um branch descartável da Neon> yarn test
 *
 * Sem a variável, o arquivo é pulado. As duas contas nascem e morrem aqui, com
 * e-mail aleatório em `.invalid`; nada que já existia no banco é tocado. Mesmo
 * assim, a produção é recusada pelo host.
 */
const URL_DE_TESTE = process.env.TEST_DATABASE_URL;
const HOSTS_DE_PRODUCAO = ["ep-long-field-ayuffw16"];

vi.hoisted(() => {
  // O `lib/prisma` lê a URL ao ser importado.
  if (process.env.TEST_DATABASE_URL) process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
});
const sessao = vi.hoisted(() => ({ usuario: null }));
vi.mock("../server/usuario", () => ({ requireUser: async () => sessao.usuario }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

describe.skipIf(!URL_DE_TESTE)("isolamento entre contas", () => {
  // Importados só depois da checagem do host, para nada conectar antes dela.
  let prisma, entradas, gastos, materiais, agenda, servicos, conta, carregarDados;

  const dia = (iso) => new Date(`${iso}T00:00:00.000Z`);
  let A, B;
  const de = {}; // ids dos registros de B

  /** Tudo de B, como o banco guarda. É a foto que nenhum ataque pode mudar. */
  const fotoDeB = async () => {
    const onde = { where: { userId: B.id }, orderBy: { id: "asc" } };
    const [u, e, g, m, a, s] = await Promise.all([
      prisma.user.findUnique({ where: { id: B.id } }),
      prisma.entrada.findMany(onde),
      prisma.gasto.findMany(onde),
      prisma.material.findMany(onde),
      prisma.agendamento.findMany(onde),
      prisma.servico.findMany(onde),
    ]);
    return JSON.parse(JSON.stringify({ u, e, g, m, a, s }));
  };
  let antes;

  beforeAll(async () => {
    if (HOSTS_DE_PRODUCAO.some((h) => new URL(URL_DE_TESTE).hostname.startsWith(h))) {
      throw new Error("TEST_DATABASE_URL aponta para a produção. Use um branch descartável.");
    }
    ({ prisma } = await import("../lib/prisma"));
    entradas = await import("./entradas");
    gastos = await import("./gastos");
    materiais = await import("./materiais");
    agenda = await import("./agenda");
    servicos = await import("./servicos");
    conta = await import("./conta");
    ({ carregarDados } = await import("../server/leitura"));

    const novaConta = (nome) => ({
      email: `isolamento-${randomUUID()}@teste.invalid`,
      nome,
      senhaHash: "nao-e-um-hash",
    });
    A = await prisma.user.create({ data: novaConta("Conta A") });
    B = await prisma.user.create({ data: novaConta("Conta B") });

    de.servicoA = (await prisma.servico.create({ data: { userId: A.id, nome: "Serviço de A" } })).id;
    de.servico = (await prisma.servico.create({ data: { userId: B.id, nome: "Serviço de B", precoPadrao: 100 } })).id;
    const base = { userId: B.id, servicoId: de.servico };
    // Uma entrada solta e um agendamento sem recebimento, para os ataques de
    // religar; e um par concluído (agendamento + entrada), para o desfazer.
    de.entrada = (await prisma.entrada.create({ data: { ...base, cliente: "Cliente B", metodo: "Pix", data: dia("2026-08-01"), valor: 150 } })).id;
    de.agendamento = (await prisma.agendamento.create({
      data: { ...base, cliente: "Cliente B", data: dia("2026-08-02"), hora: "09:00", duracao: "1h", status: "Confirmado", valor: 150 },
    })).id;
    de.concluido = (await prisma.agendamento.create({
      data: { ...base, cliente: "Cliente B", data: dia("2026-08-03"), hora: "10:00", duracao: "1h", status: "Concluído", valor: 150 },
    })).id;
    de.entradaDoConcluido = (await prisma.entrada.create({
      data: { ...base, cliente: "Cliente B", metodo: "Pix", data: dia("2026-08-03"), valor: 150, agendamentoId: de.concluido },
    })).id;
    de.gasto = (await prisma.gasto.create({ data: { userId: B.id, tipo: "trabalho", subtipo: "fixo", titulo: "Aluguel B", data: dia("2026-08-01"), valor: 900 } })).id;
    de.material = (await prisma.material.create({
      data: { userId: B.id, nome: "Cola B", quantidade: 2, unidade: "un", custo: 40, minimo: 1, compradoEm: dia("2026-08-01") },
    })).id;

    antes = await fotoDeB();
  });

  afterAll(async () => {
    if (!prisma) return;
    const ids = [A?.id, B?.id].filter(Boolean);
    // A entrada aponta para o serviço com Restrict: sai antes do cascade.
    await prisma.entrada.deleteMany({ where: { userId: { in: ids } } });
    await prisma.user.deleteMany({ where: { id: { in: ids } } });
  });

  beforeEach(() => {
    sessao.usuario = A;
  });

  const bIntacta = async () => expect(await fotoDeB()).toEqual(antes);

  // Payloads válidos em tudo, menos no id: o que barra tem que ser o dono.
  const entradaValida = () => ({ cliente: "Invasão", servicoId: de.servicoA, metodo: "Pix", data: "2026-09-01", valor: "1" });
  const gastoValido = { titulo: "Invasão", tipo: "pessoal", subtipo: "superfluo", data: "2026-09-01", valor: "1" };
  const materialValido = { nome: "Invasão", quantidade: "1", unidade: "un", custo: "1", minimo: "0", compradoEm: "2026-09-01" };
  const agendamentoValido = () => ({
    cliente: "Invasão", servicoId: de.servicoA, data: "2026-09-01", hora: "08:00", duracao: "1h", status: "Confirmado", valor: "1",
  });

  describe("atualizar e excluir com o id de B", () => {
    it.each([
      ["atualizarEntrada", () => entradas.atualizarEntrada(de.entrada, entradaValida()), "Entrada não encontrada."],
      ["excluirEntrada", () => entradas.excluirEntrada(de.entrada), "Entrada não encontrada."],
      ["atualizarGasto", () => gastos.atualizarGasto(de.gasto, gastoValido), "Gasto não encontrado."],
      ["excluirGasto", () => gastos.excluirGasto(de.gasto), "Gasto não encontrado."],
      ["atualizarMaterial", () => materiais.atualizarMaterial(de.material, materialValido), "Material não encontrado."],
      ["excluirMaterial", () => materiais.excluirMaterial(de.material), "Material não encontrado."],
      ["atualizarAgendamento", () => agenda.atualizarAgendamento(de.agendamento, agendamentoValido()), "Agendamento não encontrado."],
      ["excluirAgendamento", () => agenda.excluirAgendamento(de.agendamento), "Agendamento não encontrado."],
      ["definirPrecoPadrao", () => servicos.definirPrecoPadrao(de.servico, "1"), "Serviço não encontrado."],
    ])("%s", async (_, ataque, erro) => {
      expect(await ataque()).toEqual({ erro });
      await bIntacta();
    });
  });

  describe("concluir e desfazer", () => {
    it("concluirAgendamento num atendimento de B", async () => {
      const r = await agenda.concluirAgendamento(de.agendamento, { valor: "1", metodo: "Pix", servicoId: de.servicoA });
      expect(r).toEqual({ erro: "Agendamento não encontrado." });
      await bIntacta();
    });

    it("desfazerConclusao num atendimento de B", async () => {
      const r = await agenda.desfazerConclusao(de.concluido, { entradaId: de.entradaDoConcluido, statusAnterior: "Confirmado" });
      expect(r).toEqual({ erro: "Agendamento não encontrado." });
      await bIntacta();
    });
  });

  describe("usar ids de B ao criar", () => {
    it("serviço de B num lançamento de A", async () => {
      expect(await entradas.criarEntrada({ ...entradaValida(), servicoId: de.servico })).toEqual({ erro: "Serviço não encontrado." });
      expect(await agenda.criarAgendamento({ ...agendamentoValido(), servicoId: de.servico })).toEqual({ erro: "Serviço não encontrado." });
      expect(await agenda.concluirAgendamento(de.agendamento, { valor: "1", metodo: "Pix", servicoId: de.servico }))
        .toEqual({ erro: "Serviço não encontrado." });
      await bIntacta();
    });

    it("recriar com o id de um registro de B não sobrescreve nada", async () => {
      const log = vi.spyOn(console, "error").mockImplementation(() => {});
      for (const r of [
        await entradas.criarEntrada({ ...entradaValida(), id: de.entrada }),
        await gastos.criarGasto({ ...gastoValido, id: de.gasto }),
        await materiais.criarMaterial({ ...materialValido, id: de.material }),
        await agenda.criarAgendamento({ ...agendamentoValido(), id: de.agendamento }),
      ]) {
        expect(r).toHaveProperty("erro");
      }
      log.mockRestore();
      await bIntacta();
    });

    it("desfazer de exclusão não religa a entrada de A a um atendimento de B", async () => {
      const { id } = await entradas.criarEntrada({ ...entradaValida(), agendamentoId: de.agendamento });
      expect((await prisma.entrada.findUnique({ where: { id } })).agendamentoId).toBeNull();
      await bIntacta();
    });

    it("desfazer de exclusão não puxa a entrada de B para um atendimento de A", async () => {
      const { id } = await agenda.criarAgendamento({ ...agendamentoValido(), entradaId: de.entrada });
      expect(await prisma.entrada.findFirst({ where: { agendamentoId: id } })).toBeNull();
      await bIntacta();
    });

    it("criarServico com o nome de um serviço de B cria um de A", async () => {
      const r = await servicos.criarServico("Serviço de B");
      expect(r).toMatchObject({ jaExistia: false });
      expect(r.id).not.toBe(de.servico);
      await bIntacta();
    });

    it("substituirDados com o serviço de B (só existe fora de produção)", async () => {
      const retrato = {
        servicos: [],
        entradas: [{ id: randomUUID(), ...entradaValida(), servicoId: de.servico }],
      };
      expect(await conta.substituirDados(retrato)).toEqual({ erro: "Serviço não encontrado." });
      await bIntacta();
    });
  });

  describe("leitura", () => {
    it("A não vê nada de B", async () => {
      const dados = JSON.stringify(await carregarDados());
      for (const id of Object.entries(de).filter(([k]) => k !== "servicoA").map(([, v]) => v)) {
        expect(dados).not.toContain(id);
      }
      expect(dados).not.toContain("Cliente B");
      expect(dados).not.toContain(B.email);
    });
  });
});
