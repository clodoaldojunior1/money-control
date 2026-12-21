"use client";

import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Card from "@mui/material/Card";
import CardActionArea from "@mui/material/CardActionArea";
import Button from "@mui/material/Button";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import ScheduleRoundedIcon from "@mui/icons-material/ScheduleRounded";
import PaymentsRoundedIcon from "@mui/icons-material/PaymentsRounded";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import { useTheme, alpha } from "@mui/material/styles";
import { alphas } from "../../../theme/tokens";
import { tagSx } from "../../../theme/tagStyles";
import { horaDeMinutos } from "../../../lib/agenda";

/**
 * A altura mínima de cada layout, para o conteúdo nunca ser cortado. A linha
 * do tempo estica o horário do bloco até ela (ver `escalaElastica`).
 *
 * - `linha`: uma linha só (o atendimento de 30min) — cabe nos 28 px dele
 * - `duasLinhas`: horário e valor; nome, serviço e selo
 * - `acao`: as duas linhas mais o "Concluir e receber"
 */
export const ALTURA_DO_LAYOUT = { linha: 0, duasLinhas: 58, acao: 116 };

/** Abaixo disso, na escala, o bloco é de uma linha só. */
export const ALTURA_DE_UMA_LINHA = 48;

/**
 * Bloco alto não estica o que já mostra: mostra mais, um dado por linha
 * (como as agendas de salão e o Google Agenda fazem por altura). A partir
 * destas alturas o serviço ganha linha própria, e depois o recebimento.
 * Com o botão de concluir, os degraus sobem a altura dele.
 *
 * A partir de `ALTURA_EM_PILHA` é **um dado por linha**: horário, nome,
 * serviço, valor, status (sempre com texto, mesmo estreito) e recebimento.
 * As alturas somam o que cada linha ocupa, com o respiro de cima e de baixo.
 */
const ALTURA_EMPILHADO = 88;
const ALTURA_COM_DETALHE = 110;
const ALTURA_EM_PILHA = 140;
const ALTURA_EM_PILHA_COM_DETALHE = 164;
const ALTURA_DO_BOTAO = 48;

/**
 * Faixa lateral e selo de cada estado. Só tokens: as rampas viram no escuro.
 *
 * "Não concluído" é âmbar, como o "Aguardando sinal": é o que pede atenção.
 * O que separa os dois é o ícone (relógio × ponto) e o contorno.
 */
function aparencia(estado, status, t) {
  const aviso = { backgroundColor: alpha(t.warning, alphas.tint), color: t.onWarningTint };
  switch (estado) {
    case "concluido": return { faixa: t.accent, selo: tagSx("accent", t), icone: CheckRoundedIcon };
    case "aConcluir": return { faixa: t.warning, selo: aviso, icone: ScheduleRoundedIcon, contorno: t.warning };
    case "agora": return { faixa: t.accent2, selo: tagSx("accent2", t) };
    // "Próxima" é uma etiqueta a mais; a cor continua sendo a do status.
    default:
      return status === "Aguardando sinal"
        ? { faixa: t.warning, selo: aviso }
        : { faixa: t.accent2, selo: tagSx("accent2", t) };
  }
}

/**
 * O selo de status. Com espaço, ícone e texto; sem espaço (bloco de 30min ou
 * dividindo a largura), só o ícone — o texto continua no `aria-label` do bloco.
 * Estado sem ícone próprio vira um ponto na cor do selo.
 */
function Selo({ texto, estilo, icone: Icone, soIcone }) {
  if (soIcone) {
    return (
      <Box sx={{ width: 20, height: 20, borderRadius: 999, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", ...estilo }}>
        {Icone ? <Icone sx={{ fontSize: 14 }} /> : <Box sx={{ width: 7, height: 7, borderRadius: 999, backgroundColor: "currentColor" }} />}
      </Box>
    );
  }
  return (
    <Stack
      direction="row"
      spacing={0.5}
      sx={{ alignItems: "center", height: 22, px: 1, pl: Icone ? 0.75 : 1, borderRadius: 999, flexShrink: 0, ...estilo }}
    >
      {Icone && <Icone sx={{ fontSize: 14 }} />}
      <Typography component="span" sx={{ fontSize: 11, fontWeight: 700, lineHeight: 1, whiteSpace: "nowrap" }}>{texto}</Typography>
    </Stack>
  );
}

/**
 * A linha de detalhe de um bloco alto: o que aconteceu com o dinheiro.
 * Só o concluído tem; os outros estados já dizem tudo no selo.
 */
function detalheDe(estado, ag, money) {
  if (estado !== "concluido") return null;
  return ag.recebido
    ? { Icone: PaymentsRoundedIcon, texto: `${money(ag.recebido.valor)} recebido via ${ag.recebido.metodo}` }
    : { Icone: InfoOutlinedIcon, texto: "Sem recebimento registrado", cor: "aviso" };
}

/**
 * Um atendimento na linha do tempo.
 *
 * O bloco inteiro é um botão (abre a edição). O "Concluir e receber" fica
 * **por cima** da área clicável, e não dentro dela: botão dentro de botão é
 * HTML inválido e o leitor de tela anunciaria um só.
 *
 * O selo de status fica **sempre à direita da linha do nome**, em qualquer
 * layout: muda só se cabe o texto ou só o ícone.
 *
 * Alto o bastante, o bloco empilha: nome e selo, serviço e, por fim, o
 * recebimento — um dado por linha, em vez de espaço vazio.
 *
 * `estreito` vale quando a largura é dividida com outro atendimento que se
 * cruza com este: sai o serviço, o horário mostra só o início e o selo vira
 * ícone.
 */
export function BlocoAgendamento({ bloco, estado, layout, rotulos, money, estreito, onAbrir, onConcluir, sx }) {
  const { custom } = useTheme();
  const t = custom.tokens;
  const { ag, ini, fim } = bloco;
  const { faixa, selo, icone, contorno } = aparencia(estado, ag.status, t);
  const apagado = estado === "concluido";
  const umaLinha = layout === "linha";
  const comAcao = layout === "acao" && onConcluir;
  const folgado = sx.height >= 88;
  const extra = comAcao ? ALTURA_DO_BOTAO : 0;
  const emPilha = sx.height >= ALTURA_EM_PILHA + extra;
  const empilhado = sx.height >= ALTURA_EMPILHADO + extra;
  const cabeDetalhe = sx.height >= (emPilha ? ALTURA_EM_PILHA_COM_DETALHE : ALTURA_COM_DETALHE) + extra;
  const detalhe = cabeDetalhe ? detalheDe(estado, ag, money) : null;
  const linhaDeDetalhe = detalhe && (
    <Stack direction="row" spacing={0.5} sx={{ alignItems: "center", minWidth: 0, color: detalhe.cor === "aviso" ? t.onWarningTint : "text.secondary" }}>
      <detalhe.Icone sx={{ fontSize: 14, flexShrink: 0 }} />
      <Typography noWrap sx={{ fontSize: 12, fontWeight: 600 }}>{detalhe.texto}</Typography>
    </Stack>
  );
  const etiqueta = rotulos.etiqueta && (
    <Box sx={{ px: 1, height: 20, display: "flex", alignItems: "center", borderRadius: 999, backgroundColor: t.accent2, color: t.onAccent, fontSize: 10.5, fontWeight: 700, whiteSpace: "nowrap", flexShrink: 0 }}>
      {rotulos.etiqueta}
    </Box>
  );

  const valor = (tamanho) => (
    <Typography sx={{ fontSize: tamanho, fontWeight: 800, flexShrink: 0 }}>{money(ag.value)}</Typography>
  );
  const seloDoBloco = <Selo texto={rotulos.selo} estilo={selo} icone={icone} soIcone={umaLinha || estreito} />;

  const descricao = `${ag.name}, ${ag.service}, ${horaDeMinutos(ini)} às ${horaDeMinutos(fim)}, ${money(ag.value)}, ${rotulos.selo.toLowerCase()}`;

  return (
    <Card
      sx={{
        position: "absolute",
        display: "flex",
        overflow: "hidden",
        // Com 28 px de altura, o raio normal vira pílula.
        borderRadius: umaLinha ? "8px" : `${custom.radius.md + 2}px`,
        backgroundColor: t.surface,
        boxShadow: contorno ? `inset 0 0 0 1.5px ${contorno}` : t.shadow.sm,
        ...sx,
      }}
    >
      <CardActionArea onClick={onAbrir} aria-label={descricao} sx={{ position: "absolute", inset: 0 }} />
      <Box sx={{ width: 4, flexShrink: 0, backgroundColor: faixa }} />

      {umaLinha ? (
        // Uma linha: horário, nome, selo e valor.
        <Stack
          direction="row"
          spacing={1}
          sx={{
            flex: 1,
            minWidth: 0,
            px: estreito ? 1 : 1.5,
            alignItems: "center",
            pointerEvents: "none",
            color: apagado ? "text.secondary" : "text.primary",
          }}
        >
          {!estreito && (
            <Typography sx={{ fontSize: 11.5, fontWeight: 700, color: "text.secondary", flexShrink: 0 }}>{horaDeMinutos(ini)}</Typography>
          )}
          <Typography noWrap sx={{ fontSize: 13.5, fontWeight: 800, flex: 1, minWidth: 0 }}>{ag.name}</Typography>
          {seloDoBloco}
          {!estreito && valor(13)}
        </Stack>
      ) : (
        <Stack
          sx={{
            flex: 1,
            minWidth: 0,
            px: estreito ? 1.25 : 1.5,
            py: folgado || comAcao ? 1.5 : 1,
            gap: emPilha ? 0.5 : 0.375,
            pointerEvents: "none",
            color: apagado ? "text.secondary" : "text.primary",
          }}
        >
          {emPilha ? (
            // Um dado por linha.
            <>
              <Stack direction="row" spacing={1} sx={{ alignItems: "center", minWidth: 0 }}>
                <Typography noWrap sx={{ fontSize: 11.5, fontWeight: 700, color: "text.secondary", minWidth: 0 }}>
                  {horaDeMinutos(ini)} – {horaDeMinutos(fim)}
                </Typography>
                {!estreito && etiqueta}
              </Stack>
              <Typography noWrap sx={{ fontSize: 15.5, fontWeight: 800 }}>{ag.name}</Typography>
              <Typography noWrap sx={{ fontSize: 12.5, color: "text.secondary" }}>{ag.service} · {ag.dur}</Typography>
              {valor(14)}
              <Stack direction="row"><Selo texto={rotulos.selo} estilo={selo} icone={icone} /></Stack>
              {linhaDeDetalhe}
            </>
          ) : (
            <>
            <Stack direction="row" spacing={1} sx={{ alignItems: "center", minWidth: 0 }}>
              <Typography noWrap sx={{ fontSize: 11.5, fontWeight: 700, color: "text.secondary", flexShrink: 0 }}>
                {estreito ? horaDeMinutos(ini) : `${horaDeMinutos(ini)} – ${horaDeMinutos(fim)}`}
              </Typography>
              {!estreito && etiqueta}
              <Box sx={{ flex: 1 }} />
              {valor(14)}
            </Stack>

            {empilhado ? (
              <>
                <Stack direction="row" spacing={1} sx={{ alignItems: "center", minWidth: 0 }}>
                  <Typography noWrap sx={{ fontSize: 15.5, fontWeight: 800, flex: 1, minWidth: 0 }}>{ag.name}</Typography>
                  {seloDoBloco}
                </Stack>
                <Typography noWrap sx={{ fontSize: 12.5, color: "text.secondary" }}>{ag.service} · {ag.dur}</Typography>
                {linhaDeDetalhe}
              </>
            ) : (
              <Stack direction="row" spacing={1} sx={{ alignItems: "center", minWidth: 0 }}>
                <Typography noWrap sx={{ fontSize: 15.5, fontWeight: 800, flexShrink: estreito ? 1 : 0, minWidth: 0, maxWidth: estreito ? "none" : "60%" }}>{ag.name}</Typography>
                {estreito ? <Box sx={{ flex: 1 }} /> : (
                  <Typography noWrap sx={{ fontSize: 12.5, color: "text.secondary", flex: 1, minWidth: 0 }}>
                    {ag.service} · {ag.dur}
                  </Typography>
                )}
                {seloDoBloco}
              </Stack>
            )}
            </>
          )}

          {comAcao && (
            <>
              <Box sx={{ flex: 1, minHeight: 8 }} />
              <Stack direction="row" sx={{ justifyContent: "flex-end" }}>
                <Button
                  variant="contained"
                  size="small"
                  onClick={onConcluir}
                  startIcon={estreito ? null : <PaymentsRoundedIcon />}
                  sx={{ pointerEvents: "auto", position: "relative", zIndex: 1, fontWeight: 800, px: 1.5, whiteSpace: "nowrap", ...(estreito && { flex: 1 }) }}
                >
                  {estreito ? "Concluir" : "Concluir e receber"}
                </Button>
              </Stack>
            </>
          )}
        </Stack>
      )}
    </Card>
  );
}
