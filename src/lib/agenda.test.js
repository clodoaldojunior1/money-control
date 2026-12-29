import { describe, expect, it } from "vitest";
import {
  MENOR_VAGA,
  duracaoEmMinutos,
  duracaoLegivel,
  emQuanto,
  escalaElastica,
  estadoDoBloco,
  horaDeMinutos,
  minutos,
  montarDia,
  proximaDoDia,
} from "./agenda";

const ag = (id, hour, dur, status = "Confirmado") => ({ id, hour, dur, status });
const resumo = (blocos) => blocos.map((b) => [b.ag.id, b.ini, b.fim, b.coluna, b.colunas]);

describe("horas e durações", () => {
  it("minutos e horaDeMinutos são inversas", () => {
    expect(minutos("09:30")).toBe(570);
    expect(minutos("00:00")).toBe(0);
    expect(horaDeMinutos(570)).toBe("09:30");
    expect(horaDeMinutos(minutos("23:59"))).toBe("23:59");
  });

  it("duracaoEmMinutos entende os formatos do app", () => {
    expect(duracaoEmMinutos("30min")).toBe(30);
    expect(duracaoEmMinutos("1h")).toBe(60);
    expect(duracaoEmMinutos("1h30")).toBe(90);
    expect(duracaoEmMinutos("2h30")).toBe(150);
    expect(duracaoEmMinutos(" 2h ")).toBe(120);
  });

  it("formato desconhecido vale uma hora", () => {
    expect(duracaoEmMinutos("meia hora")).toBe(60);
    expect(duracaoEmMinutos("")).toBe(60);
    expect(duracaoEmMinutos("0min")).toBe(60);
  });

  it("duracaoLegivel", () => {
    expect(duracaoLegivel(40)).toBe("40min");
    expect(duracaoLegivel(420)).toBe("7h");
    expect(duracaoLegivel(150)).toBe("2h30");
    expect(duracaoLegivel(65)).toBe("1h05");
  });

  it("emQuanto não fica negativo", () => {
    expect(emQuanto(140)).toBe("em 2h20");
    expect(emQuanto(-5)).toBe("em 0min");
  });
});

describe("montarDia: janela", () => {
  it("dia vazio é a janela padrão inteira livre", () => {
    expect(montarDia([])).toEqual({ inicio: 480, fim: 1080, blocos: [], livres: [{ ini: 480, fim: 1080 }] });
  });

  it("estende em horas cheias para caber quem começa cedo ou termina tarde", () => {
    const dia = montarDia([ag("a", "07:30", "1h"), ag("b", "17:45", "30min"), ag("c", "18:00", "30min")]);
    expect(dia.inicio).toBe(7 * 60);
    expect(dia.fim).toBe(19 * 60);
  });
});

describe("montarDia: colunas de sobreposição", () => {
  it("quem se cruza divide a largura; quem encosta não", () => {
    const dia = montarDia([ag("c", "11:00", "1h"), ag("a", "09:00", "2h"), ag("b", "10:00", "1h")]);
    expect(resumo(dia.blocos)).toEqual([
      ["a", 540, 660, 0, 2],
      ["b", 600, 660, 1, 2],
      ["c", 660, 720, 0, 1],
    ]);
  });

  it("reaproveita a primeira coluna que vagou dentro do grupo", () => {
    const dia = montarDia([ag("a", "09:00", "1h"), ag("b", "09:30", "1h30"), ag("c", "10:00", "1h")]);
    expect(resumo(dia.blocos)).toEqual([
      ["a", 540, 600, 0, 2],
      ["b", 570, 660, 1, 2],
      ["c", 600, 660, 0, 2],
    ]);
  });

  it("três ao mesmo tempo pedem três colunas", () => {
    const dia = montarDia([ag("a", "09:00", "1h"), ag("b", "09:00", "1h"), ag("c", "09:00", "1h")]);
    expect(dia.blocos.map((b) => [b.coluna, b.colunas])).toEqual([[0, 3], [1, 3], [2, 3]]);
  });

  it("empate de horário ordena pelo id, sempre igual (armadilha 3)", () => {
    const ida = montarDia([ag("b", "09:00", "1h"), ag("a", "09:00", "1h")]);
    const volta = montarDia([ag("a", "09:00", "1h"), ag("b", "09:00", "1h")]);
    expect(ida.blocos.map((b) => b.ag.id)).toEqual(["a", "b"]);
    expect(resumo(volta.blocos)).toEqual(resumo(ida.blocos));
  });
});

describe("montarDia: horários livres", () => {
  it("livre antes, entre e depois", () => {
    const dia = montarDia([ag("a", "09:00", "1h"), ag("b", "13:00", "2h")]);
    expect(dia.livres).toEqual([
      { ini: 480, fim: 540 },
      { ini: 600, fim: 780 },
      { ini: 900, fim: 1080 },
    ]);
  });

  it(`buraco menor que ${MENOR_VAGA} min não vira encaixe`, () => {
    const dia = montarDia([ag("a", "08:30", "1h"), ag("b", "10:00", "7h30")]);
    // 08:00–08:30 e 09:30–10:00 têm 30 min cada; 17:30–18:00 também.
    expect(dia.livres).toEqual([]);
  });

  it("um atendimento longo cobre os que começam dentro dele", () => {
    const dia = montarDia([ag("a", "09:00", "4h"), ag("b", "10:00", "1h")]);
    expect(dia.livres).toEqual([
      { ini: 480, fim: 540 },
      { ini: 780, fim: 1080 },
    ]);
  });
});

describe("escalaElastica", () => {
  it("sem altura mínima é linear", () => {
    const dia = montarDia([ag("a", "09:00", "1h")]);
    const { y, altura } = escalaElastica(dia, () => 0, 2);
    expect(altura).toBe((1080 - 480) * 2);
    expect(y(480)).toBe(0);
    expect(y(540)).toBe(120);
    expect(y(570)).toBe(180);
    expect(y(2000)).toBe(altura);
  });

  it("estica só os trechos do bloco que não cabe, e empurra o resto", () => {
    const dia = montarDia([ag("a", "09:00", "30min")]);
    const { y, altura } = escalaElastica(dia, (b) => (b.ag.id === "a" ? 60 : 0), 1);
    expect(y(540)).toBe(60);
    expect(y(570) - y(540)).toBe(60);
    expect(y(600) - y(570)).toBe(30);
    expect(altura).toBe(600 + 30);
  });

  it("nunca encolhe um bloco que já cabe", () => {
    const dia = montarDia([ag("a", "09:00", "2h")]);
    const { y, altura } = escalaElastica(dia, () => 40, 1);
    expect(y(660) - y(540)).toBe(120);
    expect(altura).toBe(600);
  });
});

describe("estadoDoBloco", () => {
  const [bloco] = montarDia([ag("a", "10:00", "1h")]).blocos; // 600–660

  it("concluído vale em qualquer dia", () => {
    const concluido = { ...bloco, ag: { ...bloco.ag, status: "Concluído" } };
    for (const relacao of ["passado", "hoje", "futuro"]) {
      expect(estadoDoBloco(concluido, { relacao, agora: 900 })).toBe("concluido");
    }
  });

  it("dia passado sem conclusão é a concluir", () => {
    expect(estadoDoBloco(bloco, { relacao: "passado", agora: null })).toBe("aConcluir");
  });

  it("hoje: depois do fim, durante, a próxima e as demais", () => {
    expect(estadoDoBloco(bloco, { relacao: "hoje", agora: 660 })).toBe("aConcluir");
    expect(estadoDoBloco(bloco, { relacao: "hoje", agora: 600 })).toBe("agora");
    expect(estadoDoBloco(bloco, { relacao: "hoje", agora: 590, proximaId: "a" })).toBe("proxima");
    expect(estadoDoBloco(bloco, { relacao: "hoje", agora: 590, proximaId: "x" })).toBe("confirmado");
  });

  it("hoje antes de saber o agora não mostra selo de tempo", () => {
    expect(estadoDoBloco(bloco, { relacao: "hoje", agora: null, proximaId: "a" })).toBe("confirmado");
  });

  it("futuro mostra o status gravado", () => {
    const aguardando = { ...bloco, ag: { ...bloco.ag, status: "Aguardando sinal" } };
    expect(estadoDoBloco(aguardando, { relacao: "futuro", agora: 2000 })).toBe("aguardando");
    expect(estadoDoBloco(bloco, { relacao: "futuro", agora: 2000 })).toBe("confirmado");
  });
});

describe("proximaDoDia", () => {
  const { blocos } = montarDia([
    ag("a", "09:00", "1h"),
    ag("b", "11:00", "1h", "Concluído"),
    ag("c", "14:00", "1h"),
  ]);

  it("é o primeiro que ainda não começou e não foi concluído", () => {
    expect(proximaDoDia(blocos, 8 * 60)).toBe("a");
    expect(proximaDoDia(blocos, 9 * 60)).toBe("c");
  });

  it("sem agora ou sem ninguém depois, nenhuma", () => {
    expect(proximaDoDia(blocos, null)).toBeNull();
    expect(proximaDoDia(blocos, 15 * 60)).toBeNull();
  });
});
