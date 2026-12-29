import { beforeEach, describe, expect, it, vi } from "vitest";
import { Prisma } from "@prisma/client";

// O banco sai de cena: o Prisma falso devolve exatamente o que o de verdade
// devolve (Decimal e @db.Date em meia-noite UTC), e o teste olha só a
// conversão. Os testes com banco de verdade estão em `isolamento.test.js`.
const prisma = vi.hoisted(() => ({
  entrada: { findMany: vi.fn() },
  gasto: { findMany: vi.fn() },
  material: { findMany: vi.fn() },
  agendamento: { findMany: vi.fn() },
  servico: { findMany: vi.fn() },
}));
vi.mock("../lib/prisma", () => ({ prisma }));
vi.mock("./usuario", () => ({
  requireUser: vi.fn().mockResolvedValue({
    id: "u1", nome: "Ana", studio: "Studio Ana", whatsapp: null, email: "ana@exemplo.com", senhaHash: "$2b$10$naoSai",
  }),
}));

const { carregarDados } = await import("./leitura");

const D = (v) => new Prisma.Decimal(v);
const dataDoBanco = (iso) => new Date(`${iso}T00:00:00.000Z`);

beforeEach(() => {
  prisma.entrada.findMany.mockResolvedValue([
    {
      id: "e1", cliente: "Bia", servicoId: "s1", servico: { nome: "Volume brasileiro" }, metodo: "Pix",
      agendamentoId: "a1", data: dataDoBanco("2026-08-01"), valor: D("180.50"),
    },
  ]);
  prisma.gasto.findMany.mockResolvedValue([
    { id: "g1", tipo: "trabalho", subtipo: "variavel", titulo: "Cola", data: dataDoBanco("2027-01-01"), valor: D("49.90") },
  ]);
  prisma.material.findMany.mockResolvedValue([
    { id: "m1", nome: "Fio 0.07", quantidade: 3, unidade: "bandeja", custo: D("32.00"), minimo: 1, compradoEm: dataDoBanco("2026-12-31") },
  ]);
  prisma.agendamento.findMany.mockResolvedValue([
    {
      id: "a1", cliente: "Bia", servicoId: "s1", servico: { nome: "Volume brasileiro" }, data: dataDoBanco("2026-08-01"),
      hora: "09:00", duracao: "2h", status: "Concluído", valor: D("200.00"),
      entrada: { id: "e1", valor: D("180.50"), metodo: "Pix" },
    },
    {
      id: "a2", cliente: "Cris", servicoId: "s1", servico: { nome: "Volume brasileiro" }, data: dataDoBanco("2026-08-02"),
      hora: "14:00", duracao: "1h", status: "Confirmado", valor: D("150.00"), entrada: null,
    },
  ]);
  prisma.servico.findMany.mockResolvedValue([
    { id: "s1", nome: "Volume brasileiro", precoPadrao: D("200.00"), duracaoPadrao: "2h", ativo: true },
    { id: "s2", nome: "Remoção", precoPadrao: null, duracaoPadrao: null, ativo: false },
  ]);
});

describe("carregarDados: a borda de conversão", () => {
  it("toda consulta é escopada pelo dono", async () => {
    await carregarDados();
    for (const tabela of Object.values(prisma)) {
      expect(tabela.findMany.mock.calls[0][0].where).toEqual({ userId: "u1" });
    }
  });

  it("Decimal vira Number", async () => {
    const d = await carregarDados();
    const [entrada, gasto] = d.items;
    expect(entrada.value).toBe(180.5);
    expect(gasto.value).toBe(49.9);
    expect(d.materiais[0].cost).toBe(32);
    expect(d.agendamentos[0].value).toBe(200);
    expect(d.servicos.map((s) => s.precoPadrao)).toEqual([200, null]);
  });

  it("@db.Date vira o mesmo dia em ISO, sem voltar um (armadilha 8)", async () => {
    const d = await carregarDados();
    expect(d.items[0].iso).toBe("2026-08-01");
    expect(d.items[1].iso).toBe("2027-01-01");
    expect(d.materiais[0].iso).toBe("2026-12-31");
    expect(d.agendamentos.map((a) => a.date)).toEqual(["2026-08-01", "2026-08-02"]);
  });

  it("os derivados nascem aqui: rótulo curto, categoria e tipo", async () => {
    const d = await carregarDados();
    expect(d.items[0]).toMatchObject({ kind: "in", date: "01 ago", service: "Volume brasileiro", servicoId: "s1" });
    expect(d.items[1]).toMatchObject({ kind: "out", date: "01 jan", cat: "Material", sub: "variavel" });
  });

  it("o recebido do agendamento é o que entrou, que pode diferir do agendado", async () => {
    const d = await carregarDados();
    expect(d.agendamentos[0].recebido).toEqual({ entradaId: "e1", valor: 180.5, metodo: "Pix" });
    expect(d.agendamentos[1].recebido).toBeNull();
  });

  it("nada que não é serializável atravessa para o cliente", async () => {
    const d = await carregarDados();
    expect(JSON.parse(JSON.stringify(d))).toEqual(d);
  });

  it("o hash da senha não sai do servidor", async () => {
    const d = await carregarDados();
    expect(d.conta).toEqual({ nome: "Ana", studio: "Studio Ana", whatsapp: null, email: "ana@exemplo.com" });
    expect(JSON.stringify(d)).not.toContain("naoSai");
  });
});
