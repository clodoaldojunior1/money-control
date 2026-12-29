import { describe, expect, it } from "vitest";
import {
  dataDeISO,
  dataUTCDeISO,
  deslocarDia,
  deslocarPeriodo,
  diaCurto,
  diaCurtoComSemana,
  diaDaSemanaCurto,
  diaPorExtenso,
  isoDeData,
  isoDeDataUTC,
  noPeriodo,
  periodoAnterior,
  periodoDe,
  periodoSeguinte,
  rotuloDaSemana,
  rotuloDoPeriodo,
  semanaDe,
} from "./periodo";

describe("o fuso dos testes", () => {
  // Se isto falhar, os testes de data abaixo deixam de provar alguma coisa.
  it("está a oeste de Greenwich", () => {
    expect(new Date(2026, 7, 1).getTimezoneOffset()).toBeGreaterThan(0);
  });
});

describe("datas ISO sem passar por UTC (armadilha 7)", () => {
  it("dataDeISO monta meia-noite local do mesmo dia", () => {
    const d = dataDeISO("2026-08-01");
    expect([d.getFullYear(), d.getMonth(), d.getDate(), d.getHours()]).toEqual([2026, 7, 1, 0]);
  });

  it("o construtor com string voltaria um dia, que é o erro que dataDeISO evita", () => {
    expect(new Date("2026-08-01").getDate()).toBe(31);
  });

  it("isoDeData é a inversa de dataDeISO", () => {
    for (const iso of ["2026-01-01", "2026-02-28", "2028-02-29", "2026-12-31"]) {
      expect(isoDeData(dataDeISO(iso))).toBe(iso);
    }
  });
});

describe("datas do banco, @db.Date em meia-noite UTC (armadilha 8)", () => {
  it("isoDeDataUTC lê o dia gravado, não o anterior", () => {
    const doBanco = new Date(Date.UTC(2026, 7, 1));
    expect(isoDeDataUTC(doBanco)).toBe("2026-08-01");
    // O getter local erraria por um dia, neste fuso:
    expect(isoDeData(doBanco)).toBe("2026-07-31");
  });

  it("dataUTCDeISO grava meia-noite UTC e volta igual por isoDeDataUTC", () => {
    const d = dataUTCDeISO("2026-12-31");
    expect(d.toISOString()).toBe("2026-12-31T00:00:00.000Z");
    expect(isoDeDataUTC(d)).toBe("2026-12-31");
  });

  it("o primeiro dia do ano não vira o último do ano anterior", () => {
    expect(isoDeDataUTC(dataUTCDeISO("2027-01-01"))).toBe("2027-01-01");
  });
});

describe("períodos", () => {
  it("periodoDe corta o mês", () => {
    expect(periodoDe("2026-08-15")).toBe("2026-08");
  });

  it("deslocarPeriodo vira o ano nos dois sentidos", () => {
    expect(deslocarPeriodo("2026-01", -1)).toBe("2025-12");
    expect(deslocarPeriodo("2026-12", 1)).toBe("2027-01");
    expect(deslocarPeriodo("2026-08", 0)).toBe("2026-08");
    expect(deslocarPeriodo("2026-03", -14)).toBe("2025-01");
    expect(deslocarPeriodo("2026-11", 26)).toBe("2029-01");
  });

  it("anterior e seguinte são deslocamentos de um", () => {
    expect(periodoAnterior("2026-01")).toBe("2025-12");
    expect(periodoSeguinte("2026-12")).toBe("2027-01");
  });

  it("noPeriodo filtra pelo prefixo do iso e tolera item sem iso", () => {
    const itens = [{ iso: "2026-08-01" }, { iso: "2026-09-01" }, { iso: "2026-08-31" }, {}];
    expect(itens.filter(noPeriodo("2026-08"))).toEqual([{ iso: "2026-08-01" }, { iso: "2026-08-31" }]);
  });

  it("rotuloDoPeriodo mostra ou omite o ano quando pedido", () => {
    expect(rotuloDoPeriodo("2026-08", { comAno: true })).toBe("agosto de 2026");
    expect(rotuloDoPeriodo("2026-08", { comAno: false })).toBe("agosto");
  });
});

describe("rótulos de dia", () => {
  it("diaCurto tira o ' de ' e o ponto do pt-BR", () => {
    expect(diaCurto("2026-08-01")).toBe("01 ago");
    expect(diaCurto("2026-12-25")).toBe("25 dez");
  });

  it("diaPorExtenso começa com maiúscula", () => {
    expect(diaPorExtenso("2026-08-01")).toBe("Sábado, 1 de agosto");
  });

  it("dia da semana curto e com número", () => {
    expect(diaDaSemanaCurto("2026-12-14")).toBe("SEG");
    expect(diaCurtoComSemana("2026-12-15")).toBe("ter, 15 dez");
  });
});

describe("semana da Agenda", () => {
  it("deslocarDia atravessa mês e ano", () => {
    expect(deslocarDia("2026-12-31", 1)).toBe("2027-01-01");
    expect(deslocarDia("2026-03-01", -1)).toBe("2026-02-28");
    expect(deslocarDia("2028-03-01", -1)).toBe("2028-02-29");
  });

  it("semanaDe vai de segunda a domingo, de qualquer dia dela", () => {
    const esperada = ["2026-12-14", "2026-12-15", "2026-12-16", "2026-12-17", "2026-12-18", "2026-12-19", "2026-12-20"];
    expect(semanaDe("2026-12-14")).toEqual(esperada); // segunda
    expect(semanaDe("2026-12-17")).toEqual(esperada); // quinta
    expect(semanaDe("2026-12-20")).toEqual(esperada); // domingo
  });

  it("a semana que cruza o ano", () => {
    expect(semanaDe("2027-01-01")).toEqual([
      "2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02", "2027-01-03",
    ]);
  });

  it("rotuloDaSemana dentro do mês e cruzando o mês", () => {
    expect(rotuloDaSemana(semanaDe("2026-12-14"))).toEqual({ mes: "Dezembro", intervalo: "14 a 20" });
    expect(rotuloDaSemana(semanaDe("2027-01-01"))).toEqual({ mes: "Dez – Jan", intervalo: "28 a 3" });
  });
});
