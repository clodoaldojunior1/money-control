/**
 * A geometria do dia da Agenda: onde cada atendimento cai na linha do tempo,
 * quem divide coluna com quem, onde sobra horário e em que estado cada um está.
 *
 * Tudo aqui é puro e trabalha em **minutos desde a meia-noite**. O "agora"
 * entra como argumento (ver `useAgora`), nunca é lido aqui dentro: o mesmo
 * dia tem que montar igual no servidor e no cliente.
 */

/** Janela padrão do dia, ampliada quando há atendimento fora dela. */
const JANELA_PADRAO = { inicio: 8 * 60, fim: 18 * 60 };

/**
 * O menor horário livre que vira "Encaixar cliente". Fica em 1 h mesmo com o
 * atendimento de 30min existindo: um encaixe de meia hora tem 32 px de altura,
 * pouco para o rótulo, e raramente é o que ela procura.
 */
export const MENOR_VAGA = 60;

const pad = (n) => String(n).padStart(2, "0");

/** "09:30" → 570 */
export function minutos(hora) {
  const [h, m] = String(hora).split(":").map(Number);
  return h * 60 + (m || 0);
}

/** 570 → "09:30" */
export function horaDeMinutos(total) {
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
}

/** "2h30" → 150, "1h" → 60, "30min" → 30. Formato desconhecido vale uma hora. */
export function duracaoEmMinutos(duracao) {
  const texto = String(duracao).trim();
  const soMinutos = /^(\d+)\s*min$/.exec(texto);
  if (soMinutos) return Number(soMinutos[1]) || 60;
  const m = /^(\d+)h(\d{1,2})?$/.exec(texto);
  if (!m) return 60;
  return Number(m[1]) * 60 + Number(m[2] || 0);
}

/** 150 → "2h30", 420 → "7h", 40 → "40min" */
export function duracaoLegivel(total) {
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (!h) return `${m}min`;
  return m ? `${h}h${pad(m)}` : `${h}h`;
}

/** Comparador de ordem total (armadilha 3): início, fim e, por fim, o id. */
const porHorario = (a, b) => a.ini - b.ini || a.fim - b.fim || String(a.ag.id).localeCompare(String(b.ag.id));

/**
 * Monta o dia: janela visível, blocos com coluna e horários livres.
 *
 * - A janela é a padrão (08–18) estendida, em horas cheias, para conter o
 *   primeiro e o último atendimento.
 * - Atendimentos que se cruzam formam um grupo; dentro dele cada um pega a
 *   primeira coluna livre, e todos do grupo dividem a largura pelo número de
 *   colunas que o grupo precisou.
 * - Livre é todo intervalo de pelo menos `MENOR_VAGA` sem ninguém.
 */
export function montarDia(agenda) {
  const blocos = agenda
    .map((ag) => {
      const ini = minutos(ag.hour);
      return { ag, ini, fim: ini + duracaoEmMinutos(ag.dur), coluna: 0, colunas: 1 };
    })
    .sort(porHorario);

  const inicio = Math.min(JANELA_PADRAO.inicio, ...blocos.map((b) => Math.floor(b.ini / 60) * 60));
  const fim = Math.max(JANELA_PADRAO.fim, ...blocos.map((b) => Math.ceil(b.fim / 60) * 60));

  // Grupos de sobreposição e colunas.
  let grupo = [];
  let fimDoGrupo = -1;
  const fecharGrupo = () => {
    const colunas = Math.max(1, ...grupo.map((b) => b.coluna + 1));
    for (const b of grupo) b.colunas = colunas;
    grupo = [];
  };
  for (const b of blocos) {
    if (b.ini >= fimDoGrupo && grupo.length) fecharGrupo();
    const ocupadas = new Set(grupo.filter((o) => o.fim > b.ini).map((o) => o.coluna));
    let coluna = 0;
    while (ocupadas.has(coluna)) coluna += 1;
    b.coluna = coluna;
    grupo.push(b);
    fimDoGrupo = Math.max(fimDoGrupo, b.fim);
  }
  if (grupo.length) fecharGrupo();

  // Horários livres entre os intervalos ocupados.
  const livres = [];
  let cursor = inicio;
  for (const b of blocos) {
    if (b.ini - cursor >= MENOR_VAGA) livres.push({ ini: cursor, fim: b.ini });
    cursor = Math.max(cursor, b.fim);
  }
  if (fim - cursor >= MENOR_VAGA) livres.push({ ini: cursor, fim });

  return { inicio, fim, blocos, livres };
}

/**
 * O estado de um atendimento na tela. Derivado, nunca gravado.
 *
 * - `concluido` — o status gravado
 * - `aConcluir` — já terminou (dia passado, ou hoje com o fim antes de agora)
 *   e ninguém concluiu
 * - `agora` — hoje, acontecendo neste minuto
 * - `proxima` — hoje, o primeiro que ainda vai começar
 * - `aguardando` / `confirmado` — o status gravado, para o futuro
 *
 * `relacao` é a do dia com hoje: `"passado"`, `"hoje"` ou `"futuro"`. Sem
 * `agora` (antes de montar no cliente) o dia de hoje não tem nem `aConcluir`
 * nem `proxima` — melhor faltar um selo do que mostrar um errado.
 */
export function estadoDoBloco(bloco, { relacao, agora, proximaId }) {
  const { ag } = bloco;
  if (ag.status === "Concluído") return "concluido";
  if (relacao === "passado") return "aConcluir";
  if (relacao === "hoje" && agora != null) {
    if (agora >= bloco.fim) return "aConcluir";
    if (agora >= bloco.ini) return "agora";
    if (ag.id === proximaId) return "proxima";
  }
  return ag.status === "Aguardando sinal" ? "aguardando" : "confirmado";
}

/** O primeiro atendimento de hoje que ainda não começou. */
export function proximaDoDia(blocos, agora) {
  if (agora == null) return null;
  return blocos.find((b) => b.ini > agora && b.ag.status !== "Concluído")?.ag.id ?? null;
}

/** "em 2h20", "em 15min" */
export function emQuanto(minutosAte) {
  return `em ${duracaoLegivel(Math.max(0, minutosAte))}`;
}
