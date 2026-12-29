import { describe, expect, it, vi } from "vitest";
import { DadoInvalido, comResultado, dia, diaISO, dinheiro, hora, inteiro, servicoDoUsuario, texto, umDe } from "./escrita";

// Server Action é endpoint: o que chega aqui pode não ter passado pelo
// formulário. Por isso os casos são os que o formulário nunca mandaria.

describe("texto", () => {
  it("apara as pontas", () => {
    expect(texto("  Ana  ", "Nome")).toBe("Ana");
  });

  it("recusa vazio, só espaços, null e undefined", () => {
    for (const v of ["", "   ", null, undefined]) {
      expect(() => texto(v, "Nome")).toThrow(new DadoInvalido("Nome é obrigatório."));
    }
  });

  it("usa o padrão quando há um", () => {
    expect(texto("  ", "Descrição", { padrao: "Gasto sem descrição" })).toBe("Gasto sem descrição");
  });
});

describe("dinheiro", () => {
  it("aceita número e string numérica positivos", () => {
    expect(dinheiro("150.5")).toBe(150.5);
    expect(dinheiro(0.01)).toBe(0.01);
  });

  it("recusa zero, negativo, texto, vazio e infinito", () => {
    for (const v of [0, "0", -10, "-0.01", "abc", "", null, undefined, Infinity, NaN]) {
      expect(() => dinheiro(v), String(v)).toThrow(DadoInvalido);
    }
  });

  it("a mensagem leva o nome do campo", () => {
    expect(() => dinheiro(0, "Custo")).toThrow("Custo precisa ser maior que zero.");
  });
});

describe("inteiro", () => {
  it("aceita inteiros a partir do mínimo", () => {
    expect(inteiro("0", "Estoque mínimo")).toBe(0);
    expect(inteiro(3, "Quantidade", { minimo: 1 })).toBe(3);
  });

  it("recusa fração, abaixo do mínimo e texto", () => {
    expect(() => inteiro("1.5", "Quantidade")).toThrow(DadoInvalido);
    expect(() => inteiro(0, "Quantidade", { minimo: 1 })).toThrow(DadoInvalido);
    expect(() => inteiro(-1, "Estoque mínimo")).toThrow(DadoInvalido);
    expect(() => inteiro("dois", "Quantidade")).toThrow(DadoInvalido);
  });
});

describe("umDe", () => {
  it("só aceita o que está na lista", () => {
    expect(umDe(" fixo ", ["fixo", "variavel"], "Natureza")).toBe("fixo");
    expect(() => umDe("Fixo", ["fixo"], "Natureza")).toThrow("Natureza inválido.");
    expect(() => umDe(undefined, ["fixo"], "Natureza")).toThrow(DadoInvalido);
  });
});

describe("datas e horas", () => {
  it("diaISO exige AAAA-MM-DD", () => {
    expect(diaISO(" 2026-08-01 ")).toBe("2026-08-01");
    for (const v of ["01/08/2026", "2026-8-1", "2026-08-01T00:00", "", null]) {
      expect(() => diaISO(v), String(v)).toThrow(DadoInvalido);
    }
  });

  it("dia grava meia-noite UTC do dia digitado", () => {
    expect(dia("2026-08-01").toISOString()).toBe("2026-08-01T00:00:00.000Z");
  });

  it("hora exige HH:MM de 00:00 a 23:59", () => {
    expect(hora("09:30")).toBe("09:30");
    for (const v of ["9:30", "24:00", "12:60", "12h", ""]) {
      expect(() => hora(v), v).toThrow(DadoInvalido);
    }
  });
});

describe("servicoDoUsuario", () => {
  const prismaFalso = (achado) => ({ servico: { findFirst: vi.fn().mockResolvedValue(achado) } });

  it("procura pelo id junto com o dono", async () => {
    const prisma = prismaFalso({ id: "s1" });
    await expect(servicoDoUsuario(prisma, " s1 ", "u1")).resolves.toBe("s1");
    expect(prisma.servico.findFirst).toHaveBeenCalledWith({ where: { id: "s1", userId: "u1" }, select: { id: true } });
  });

  it("serviço de outra conta não é encontrado", async () => {
    await expect(servicoDoUsuario(prismaFalso(null), "s-de-outra", "u1")).rejects.toThrow("Serviço não encontrado.");
  });

  it("sem id nem consulta o banco", async () => {
    const prisma = prismaFalso({ id: "s1" });
    await expect(servicoDoUsuario(prisma, "", "u1")).rejects.toThrow("Escolha um serviço.");
    expect(prisma.servico.findFirst).not.toHaveBeenCalled();
  });
});

describe("comResultado", () => {
  it("devolve o resultado de quem deu certo", async () => {
    await expect(comResultado(async () => ({ id: "x" }))).resolves.toEqual({ id: "x" });
  });

  it("dado inválido volta com a mensagem", async () => {
    await expect(comResultado(async () => dinheiro(0))).resolves.toEqual({ erro: "Valor precisa ser maior que zero." });
  });

  it("erro inesperado vira mensagem genérica, sem vazar o detalhe", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const r = await comResultado(async () => {
      throw new Error("connection string postgres://segredo");
    });
    expect(r).toEqual({ erro: "Não foi possível salvar. Tente de novo." });
    expect(log).toHaveBeenCalled();
    log.mockRestore();
  });
});
