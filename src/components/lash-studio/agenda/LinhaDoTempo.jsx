"use client";

import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ButtonBase from "@mui/material/ButtonBase";
import AddCircleOutlineRoundedIcon from "@mui/icons-material/AddCircleOutlineRounded";
import { useTheme } from "@mui/material/styles";
import {
  MENOR_VAGA, duracaoLegivel, emQuanto, escalaElastica, estadoDoBloco, horaDeMinutos, proximaDoDia,
} from "../../../lib/agenda";
import { ALTURA_DE_UMA_LINHA, ALTURA_DO_LAYOUT, BlocoAgendamento } from "./BlocoAgendamento";

/**
 * 64 px por hora é a escala de partida: o bloco de 1h cabe em duas linhas; o
 * de 30min, em uma. Onde o conteúdo precisa de mais, a hora estica
 * (`escalaElastica`).
 */
const PX_POR_MINUTO = 64 / 60;
/** Coluna das horas, à esquerda dos blocos. */
const COLUNA_HORAS = 52;
/** Respiro entre blocos vizinhos e entre colunas. */
const FOLGA = 4;
/** Espaço acima da primeira hora, para o rótulo dela não ser cortado. */
const TOPO = 8;

/**
 * O layout de cada bloco sai do que ele precisa mostrar, não só da altura:
 * quem tem o "Concluir e receber" ganha o layout com o botão, em qualquer
 * duração, e a escala abre espaço para ele.
 */
function layoutDe(bloco, estado, comConcluir) {
  if (estado === "aConcluir" && comConcluir) return "acao";
  const altura = (bloco.fim - bloco.ini) * PX_POR_MINUTO - FOLGA;
  return altura < ALTURA_DE_UMA_LINHA ? "linha" : "duasLinhas";
}

/** O que cada estado escreve no selo e na etiqueta do topo. */
function rotulosDe(estado, bloco, { relacao, agora }) {
  switch (estado) {
    case "concluido": return { selo: "Concluído" };
    case "aConcluir":
      return { selo: relacao === "passado" ? "Não concluído" : `Terminou às ${horaDeMinutos(bloco.fim)}` };
    case "agora": return { selo: "Em atendimento", etiqueta: "Agora" };
    case "proxima": return { selo: bloco.ag.status, etiqueta: `Próxima · ${emQuanto(bloco.ini - agora)}` };
    default: return { selo: bloco.ag.status };
  }
}

/**
 * O dia em escala: cada atendimento ocupa a altura da duração (esticada se o
 * conteúdo dele não couber), e o que sobra
 * aparece sozinho como horário livre.
 *
 * `relacao` é a do dia com hoje. Hoje ganha a linha do "agora" e perde as
 * vagas que já passaram; dia passado não oferece encaixe.
 */
export function LinhaDoTempo({ dia: { inicio, fim, blocos, livres }, relacao, agora, money, onAbrir, onConcluir, onEncaixar }) {
  const { custom } = useTheme();
  const t = custom.tokens;

  const proximaId = relacao === "hoje" ? proximaDoDia(blocos, agora) : null;
  const vistos = blocos.map((b) => {
    const estado = estadoDoBloco(b, { relacao, agora, proximaId });
    return { b, estado, layout: layoutDe(b, estado, !!onConcluir) };
  });
  const layoutPorId = new Map(vistos.map((v) => [v.b.ag.id, v.layout]));
  const escala = escalaElastica(
    { inicio, fim, blocos },
    (b) => ALTURA_DO_LAYOUT[layoutPorId.get(b.ag.id)] + FOLGA,
    PX_POR_MINUTO,
  );
  const y = (min) => TOPO + escala.y(min);
  const altura = (ini, fimDoTrecho) => escala.y(fimDoTrecho) - escala.y(ini) - FOLGA;

  const horas = [];
  for (let m = inicio; m <= fim; m += 60) horas.push(m);

  // Vagas: nenhuma no passado; hoje, só do próximo meio-hora em diante.
  const vagas = relacao === "passado" ? [] : livres
    .map((v) => {
      if (relacao !== "hoje" || agora == null) return v;
      const aPartir = Math.ceil(agora / 30) * 30;
      return { ini: Math.max(v.ini, aPartir), fim: v.fim };
    })
    .filter((v) => v.fim - v.ini >= MENOR_VAGA);

  const diaInteiroLivre = blocos.length === 0;
  const mostrarAgora = relacao === "hoje" && agora != null && agora >= inicio && agora <= fim;

  return (
    <Box sx={{ position: "relative", height: y(fim) + TOPO }}>
      {horas.map((m) => (
        <Box key={m} aria-hidden sx={{ position: "absolute", top: y(m), left: 0, right: 0 }}>
          <Typography sx={{ position: "absolute", top: -8, left: 0, fontSize: 11, fontWeight: 600, color: "text.secondary", lineHeight: "16px" }}>
            {horaDeMinutos(m)}
          </Typography>
          <Box sx={{ position: "absolute", left: COLUNA_HORAS, right: 0, height: "1px", backgroundColor: t.divider }} />
        </Box>
      ))}

      <Box sx={{ position: "absolute", top: 0, bottom: 0, left: COLUNA_HORAS, right: 0 }}>
        {vagas.map((v) => (
          <ButtonBase
            key={`livre-${v.ini}`}
            onClick={() => onEncaixar(horaDeMinutos(v.ini))}
            aria-label={`Encaixar cliente às ${horaDeMinutos(v.ini)}`}
            sx={{
              position: "absolute",
              top: y(v.ini) + FOLGA / 2,
              height: altura(v.ini, v.fim),
              left: 0,
              right: 0,
              flexDirection: "column",
              gap: 0.5,
              borderRadius: `${custom.radius.md + 2}px`,
              border: `1.5px dashed ${t.accentRamp[300]}`,
              backgroundColor: t.bg,
            }}
          >
            <Stack direction="row" spacing={0.75} sx={{ alignItems: "center", color: t.accent }}>
              <AddCircleOutlineRoundedIcon sx={{ fontSize: 18 }} />
              <Typography sx={{ fontSize: 13.5, fontWeight: 800 }}>Encaixar cliente</Typography>
            </Stack>
            <Typography sx={{ fontSize: 12, color: "text.secondary" }}>
              {diaInteiroLivre && v.ini === inicio && v.fim === fim
                ? "Livre o dia todo"
                : `Livre das ${horaDeMinutos(v.ini)} às ${horaDeMinutos(v.fim)} · ${duracaoLegivel(v.fim - v.ini)}`}
            </Typography>
          </ButtonBase>
        ))}

        {vistos.map(({ b, estado, layout }) => {
          const largura = 100 / b.colunas;
          const estreito = b.colunas > 1;
          return (
            <BlocoAgendamento
              key={b.ag.id}
              bloco={b}
              estado={estado}
              layout={layout}
              rotulos={rotulosDe(estado, b, { relacao, agora })}
              money={money}
              estreito={estreito}
              onAbrir={() => onAbrir(b.ag)}
              onConcluir={onConcluir ? () => onConcluir(b.ag) : undefined}
              sx={{
                top: y(b.ini) + FOLGA / 2,
                height: altura(b.ini, b.fim),
                left: `calc(${b.coluna * largura}% + ${b.coluna ? FOLGA / 2 : 0}px)`,
                width: estreito ? `calc(${largura}% - ${FOLGA / 2}px)` : "100%",
              }}
            />
          );
        })}
      </Box>

      {mostrarAgora && (
        <Box aria-hidden sx={{ position: "absolute", top: y(agora), left: 0, right: 0, zIndex: 2, pointerEvents: "none" }}>
          <Box sx={{ position: "absolute", left: COLUNA_HORAS - 6, right: 0, top: -1, height: 2, backgroundColor: t.accent }} />
          <Box sx={{ position: "absolute", left: COLUNA_HORAS - 9, top: -4, width: 8, height: 8, borderRadius: "50%", backgroundColor: t.accent }} />
          <Box sx={{ position: "absolute", left: 0, top: -10, width: 42, height: 20, borderRadius: 999, backgroundColor: t.accent, color: t.onAccent, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10.5, fontWeight: 800 }}>
            {horaDeMinutos(agora)}
          </Box>
        </Box>
      )}
    </Box>
  );
}
