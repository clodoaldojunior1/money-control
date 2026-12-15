/**
 * Datas e períodos do app.
 *
 * Duas regras que valem para tudo aqui:
 *
 * 1. **Nunca `new Date("2026-08-01")`.** A string ISO só com data é
 *    interpretada como UTC; no fuso do Brasil isso volta um dia. Datas ISO são
 *    partidas na mão e remontadas com `new Date(ano, mes, dia)`, que é local.
 * 2. **O que depende do "agora" não roda no servidor.** `hojeISO` e
 *    `periodoAtual` só valem depois da montagem no cliente (ver `useHoje`); o
 *    resto do arquivo é puro e a leitura do banco usa parte dele no servidor.
 *
 * Vocabulário: `iso` é um dia (`"2026-08-01"`), `periodo` é um mês
 * (`"2026-08"`).
 */

const LOCALE = "pt-BR";

const pad = (n) => String(n).padStart(2, "0");

/** "2026-08-01" → Date local (meia-noite), sem passar por UTC. */
export function dataDeISO(iso) {
  const [ano, mes, dia] = iso.split("-").map(Number);
  return new Date(ano, mes - 1, dia);
}

export function isoDeData(data) {
  return `${data.getFullYear()}-${pad(data.getMonth() + 1)}-${pad(data.getDate())}`;
}

/**
 * `Date` vindo de uma coluna `@db.Date` → "2026-08-01".
 *
 * Prisma devolve colunas de data como **meia-noite UTC** — medido contra um
 * registro de dia conhecido. Ler isso com os getters locais devolve o dia
 * anterior em qualquer fuso a oeste de Greenwich: é a regra 1 deste arquivo
 * pelo avesso. Por isso a leitura do banco usa esta função, e não `isoDeData`.
 */
export function isoDeDataUTC(data) {
  return `${data.getUTCFullYear()}-${pad(data.getUTCMonth() + 1)}-${pad(data.getUTCDate())}`;
}

/**
 * "2026-08-01" → `Date` de meia-noite **UTC**, para gravar em `@db.Date`.
 *
 * Inversa exata de `isoDeDataUTC`, e por isso não usa o construtor local: um
 * servidor a leste de Greenwich gravaria o dia anterior, e um a oeste gravaria
 * o certo — o mesmo código com resultado dependente de onde roda é pior que
 * um erro consistente.
 */
export function dataUTCDeISO(iso) {
  const [ano, mes, dia] = iso.split("-").map(Number);
  return new Date(Date.UTC(ano, mes - 1, dia));
}

/** Dia de hoje. Só chame no cliente. */
export function hojeISO() {
  return isoDeData(new Date());
}

/** "2026-08-01" → "2026-08" */
export function periodoDe(iso) {
  return iso.slice(0, 7);
}

/** Mês corrente. Só chame no cliente. */
export function periodoAtual() {
  return periodoDe(hojeISO());
}

/** Desloca o período em N meses. `deslocarPeriodo("2026-01", -1)` → "2025-12". */
export function deslocarPeriodo(periodo, meses) {
  const [ano, mes] = periodo.split("-").map(Number);
  const d = new Date(ano, mes - 1 + meses, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

export const periodoAnterior = (periodo) => deslocarPeriodo(periodo, -1);
export const periodoSeguinte = (periodo) => deslocarPeriodo(periodo, 1);

const primeiroDiaDo = (periodo) => {
  const [ano, mes] = periodo.split("-").map(Number);
  return new Date(ano, mes - 1, 1);
};

/** "2026-08" → "agosto" */
export function nomeDoMes(periodo) {
  return new Intl.DateTimeFormat(LOCALE, { month: "long" }).format(primeiroDiaDo(periodo));
}

/** "2026-08" → "agosto de 2026"; omite o ano quando é o ano corrente. */
export function rotuloDoPeriodo(periodo, { comAno = "auto" } = {}) {
  const mes = nomeDoMes(periodo);
  const ano = periodo.slice(0, 4);
  const mostrarAno = comAno === true || (comAno === "auto" && ano !== String(new Date().getFullYear()));
  return mostrarAno ? `${mes} de ${ano}` : mes;
}

/**
 * "2026-08-01" → "01 ago" (formato curto das listas).
 *
 * O pt-BR formata como "01 de ago."; o " de " e o ponto saem para caber nas
 * colunas estreitas das listas, como no design.
 */
export function diaCurto(iso) {
  return new Intl.DateTimeFormat(LOCALE, { day: "2-digit", month: "short" })
    .format(dataDeISO(iso))
    .replace(" de ", " ")
    .replace(".", "");
}

/** "2026-08-01" → "Sábado, 1 de agosto" */
export function diaPorExtenso(iso) {
  const d = dataDeISO(iso);
  const semana = new Intl.DateTimeFormat(LOCALE, { weekday: "long" }).format(d);
  const resto = new Intl.DateTimeFormat(LOCALE, { day: "numeric", month: "long" }).format(d);
  return `${semana[0].toUpperCase()}${semana.slice(1)}, ${resto}`;
}

/** "2026-08-01" → "1 de agosto" */
export function diaEMes(iso) {
  return new Intl.DateTimeFormat(LOCALE, { day: "numeric", month: "long" }).format(dataDeISO(iso));
}

/** O item pertence ao período? Aceita qualquer objeto com `iso`. */
export const noPeriodo = (periodo) => (item) => (item.iso || "").startsWith(periodo);

// — semana (Agenda) —

/** Desloca o dia em N dias. `deslocarDia("2026-12-31", 1)` → "2027-01-01". */
export function deslocarDia(iso, dias) {
  const d = dataDeISO(iso);
  return isoDeData(new Date(d.getFullYear(), d.getMonth(), d.getDate() + dias));
}

/** Os 7 dias (segunda a domingo) da semana que contém `iso`. */
export function semanaDe(iso) {
  const d = dataDeISO(iso);
  // getDay(): domingo = 0. A semana da agenda começa na segunda.
  const desdeSegunda = (d.getDay() + 6) % 7;
  const segunda = deslocarDia(iso, -desdeSegunda);
  return Array.from({ length: 7 }, (_, i) => deslocarDia(segunda, i));
}

/** "2026-12-14" → "SEG" */
export function diaDaSemanaCurto(iso) {
  return new Intl.DateTimeFormat(LOCALE, { weekday: "short" })
    .format(dataDeISO(iso))
    .replace(".", "")
    .slice(0, 3)
    .toUpperCase();
}

/** "2026-12-14" → "14" */
export const numeroDoDia = (iso) => String(Number(iso.slice(8, 10)));

/** "2026-12-15" → "ter, 15 dez" */
export function diaCurtoComSemana(iso) {
  return `${diaDaSemanaCurto(iso).toLowerCase()}, ${numeroDoDia(iso)} ${diaCurto(iso).split(" ")[1]}`;
}

/**
 * Rótulo da semana: "Dezembro · 14 a 20", ou "Dez – Jan · 28 a 3" quando ela
 * atravessa o mês.
 */
export function rotuloDaSemana(semana) {
  const primeiro = semana[0];
  const ultimo = semana[semana.length - 1];
  const intervalo = `${numeroDoDia(primeiro)} a ${numeroDoDia(ultimo)}`;
  const mesA = nomeDoMes(periodoDe(primeiro));
  const mesB = nomeDoMes(periodoDe(ultimo));
  const cap = (s) => s[0].toUpperCase() + s.slice(1);
  if (mesA === mesB) return { mes: cap(mesA), intervalo };
  return { mes: `${cap(mesA.slice(0, 3))} – ${cap(mesB.slice(0, 3))}`, intervalo };
}
