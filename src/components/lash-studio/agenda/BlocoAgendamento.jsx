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
import { useTheme, alpha } from "@mui/material/styles";
import { alphas } from "../../../theme/tokens";
import { tagSx } from "../../../theme/tagStyles";
import { horaDeMinutos } from "../../../lib/agenda";

/** Altura a partir da qual o bloco cabe em três linhas (topo, nome, selo). */
const ALTURA_COMPLETA = 88;
/** Abaixo disso (o atendimento de 30min) o bloco vira uma linha só. */
const ALTURA_MINIMA = 48;

/** Faixa lateral e selo de cada estado. Só tokens: as rampas viram no escuro. */
function aparencia(estado, status, t) {
  const aviso = { backgroundColor: alpha(t.warning, alphas.tint), color: t.onWarningTint };
  switch (estado) {
    case "concluido": return { faixa: t.accent, selo: tagSx("accent", t), icone: CheckRoundedIcon };
    case "aConcluir": return { faixa: t.accent, selo: aviso, icone: ScheduleRoundedIcon };
    case "agora": return { faixa: t.accent2, selo: tagSx("accent2", t) };
    // "Próxima" é uma etiqueta a mais; a cor continua sendo a do status.
    default:
      return status === "Aguardando sinal"
        ? { faixa: t.warning, selo: aviso }
        : { faixa: t.accent2, selo: tagSx("accent2", t) };
  }
}

function Selo({ texto, estilo, icone: Icone }) {
  return (
    <Stack
      direction="row"
      spacing={0.5}
      sx={{ alignItems: "center", height: 22, px: 1, pl: Icone ? 0.75 : 1, borderRadius: 999, flexShrink: 0, ...estilo }}
    >
      {Icone && <Icone sx={{ fontSize: 14 }} />}
      <Typography component="span" sx={{ fontSize: 11, fontWeight: 700, lineHeight: 1 }}>{texto}</Typography>
    </Stack>
  );
}

/**
 * Um atendimento na linha do tempo.
 *
 * O bloco inteiro é um botão (abre a edição). O "Concluir e receber" fica
 * **por cima** da área clicável, e não dentro dela: botão dentro de botão é
 * HTML inválido e o leitor de tela anunciaria um só.
 *
 * `estreito` vale quando a largura é dividida com outro atendimento que se
 * cruza com este — aí o serviço sai da linha do nome e o selo desce para a cor
 * da faixa.
 */
export function BlocoAgendamento({ bloco, estado, rotulos, money, estreito, onAbrir, onConcluir, sx }) {
  const { custom } = useTheme();
  const t = custom.tokens;
  const { ag, ini, fim } = bloco;
  const { faixa, selo, icone } = aparencia(estado, ag.status, t);
  const altura = sx.height;
  const completo = altura >= ALTURA_COMPLETA;
  const apagado = estado === "concluido";
  const destaque = estado === "aConcluir";
  const intervalo = `${horaDeMinutos(ini)} – ${horaDeMinutos(fim)}`;

  const valor = <Typography sx={{ fontSize: 14, fontWeight: 800, flexShrink: 0 }}>{money(ag.value)}</Typography>;

  const descricao = `${ag.name}, ${ag.service}, ${horaDeMinutos(ini)} às ${horaDeMinutos(fim)}, ${money(ag.value)}, ${rotulos.selo.toLowerCase()}`;

  return (
    <Card
      sx={{
        position: "absolute",
        display: "flex",
        overflow: "hidden",
        // Com 28 px de altura, o raio normal vira pílula.
        borderRadius: altura < ALTURA_MINIMA ? "8px" : `${custom.radius.md + 2}px`,
        backgroundColor: t.surface,
        boxShadow: destaque ? `inset 0 0 0 1.5px ${t.accent}` : t.shadow.sm,
        ...sx,
      }}
    >
      <CardActionArea onClick={onAbrir} aria-label={descricao} sx={{ position: "absolute", inset: 0 }} />
      <Box sx={{ width: 4, flexShrink: 0, backgroundColor: faixa }} />

      {altura < ALTURA_MINIMA ? (
        // Uma linha: horário, nome e valor. O status fica na cor da faixa e
        // no aria-label; o "Concluir e receber" se alcança abrindo o bloco.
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
          {!estreito && <Typography sx={{ fontSize: 13, fontWeight: 800, flexShrink: 0 }}>{money(ag.value)}</Typography>}
        </Stack>
      ) : (
      <Stack
        sx={{
          flex: 1,
          minWidth: 0,
          px: estreito ? 1.25 : 1.5,
          py: completo ? 1.5 : 1,
          gap: 0.375,
          pointerEvents: "none",
          color: apagado ? "text.secondary" : "text.primary",
        }}
      >
        <Stack direction="row" spacing={1} sx={{ alignItems: "center", minWidth: 0 }}>
          <Typography sx={{ fontSize: 11.5, fontWeight: 700, color: "text.secondary", flexShrink: 0 }}>{intervalo}</Typography>
          {rotulos.etiqueta && !estreito && (
            <Box sx={{ px: 1, height: 20, display: "flex", alignItems: "center", borderRadius: 999, backgroundColor: t.accent2, color: t.onAccent, fontSize: 10.5, fontWeight: 700, whiteSpace: "nowrap" }}>
              {rotulos.etiqueta}
            </Box>
          )}
          <Box sx={{ flex: 1 }} />
          {/* Estreito, o valor não cabe ao lado do horário: desce de linha. */}
          {!estreito && valor}
        </Stack>

        <Stack direction="row" spacing={1} sx={{ alignItems: "center", minWidth: 0 }}>
          <Typography noWrap sx={{ fontSize: 15.5, fontWeight: 800, flexShrink: estreito ? 1 : 0, minWidth: 0, maxWidth: estreito ? "none" : "60%" }}>{ag.name}</Typography>
          {!estreito && (
            <Typography noWrap sx={{ fontSize: 12.5, color: "text.secondary", flex: 1, minWidth: 0 }}>
              {ag.service} · {ag.dur}
            </Typography>
          )}
          {!completo && !estreito && <Selo texto={rotulos.selo} estilo={selo} icone={icone} />}
          {!completo && estreito && <><Box sx={{ flex: 1 }} />{valor}</>}
        </Stack>

        {completo && estreito && (
          <Typography noWrap sx={{ fontSize: 12, color: "text.secondary" }}>{ag.service} · {ag.dur}</Typography>
        )}

        {completo && (
          <>
            <Box sx={{ flex: 1 }} />
            <Stack direction="row" spacing={1} sx={{ alignItems: "center", justifyContent: "space-between" }}>
              {/* Estreito, o selo não cabe ao lado do valor: o status fica na cor da faixa. */}
              {!estreito && <Selo texto={rotulos.selo} estilo={selo} icone={icone} />}
              {estreito && !(destaque && onConcluir) && valor}
              {destaque && onConcluir && (
                <Button
                  variant="contained"
                  size="small"
                  onClick={onConcluir}
                  startIcon={estreito ? null : <PaymentsRoundedIcon />}
                  sx={{ pointerEvents: "auto", position: "relative", zIndex: 1, fontWeight: 800, px: 1.5, ...(estreito && { flex: 1 }) }}
                >
                  {estreito ? "Concluir" : "Concluir e receber"}
                </Button>
              )}
            </Stack>
          </>
        )}
      </Stack>
      )}
    </Card>
  );
}
