"use client";

import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ButtonBase from "@mui/material/ButtonBase";
import Chip from "@mui/material/Chip";
import ChevronLeftRoundedIcon from "@mui/icons-material/ChevronLeftRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import { useTheme } from "@mui/material/styles";
import { useAppData } from "../../../context/AppDataProvider";
import { diaDaSemanaCurto, diaPorExtenso, numeroDoDia, rotuloDaSemana, semanaDe } from "../../../lib/periodo";
import { HeaderIconButton } from "../ui/HeaderIconButton";

/** Até 4 pontos por dia; 5 ou mais acendem em cor de destaque ("dia cheio"). */
const MAX_PONTOS = 4;
const DIA_CHEIO = 5;

/**
 * A semana do dia selecionado, de segunda a domingo.
 *
 * Responde "quando tenho vaga?" sem abrir dia por dia: os pontos dizem quantos
 * atendimentos cada dia tem. O dia de hoje, quando não é o selecionado, leva
 * um contorno — para ela não perder onde está ao navegar.
 */
export function FaixaSemana() {
  const { custom } = useTheme();
  const t = custom.tokens;
  const {
    hoje, dia, ehHoje, contagemPorDia,
    irParaDia, irParaSemanaAnterior, irParaSemanaSeguinte, voltarParaHoje,
  } = useAppData();

  const semana = semanaDe(dia);
  const { mes, intervalo } = rotuloDaSemana(semana);

  return (
    <Stack spacing={1.25}>
      <Stack direction="row" spacing={0.75} sx={{ alignItems: "center" }}>
        <Typography sx={{ fontWeight: 700, fontSize: 15, flex: 1, minWidth: 0 }}>
          {mes}{" "}
          <Box component="span" sx={{ fontWeight: 500, color: "text.secondary" }}>· {intervalo}</Box>
        </Typography>
        {!ehHoje && (
          <Chip label="Hoje" size="small" onClick={voltarParaHoje} sx={{ fontWeight: 700, color: t.accent, backgroundColor: t.accentRamp[100] }} />
        )}
        <HeaderIconButton size={34} aria-label="Semana anterior" onClick={irParaSemanaAnterior} sx={{ borderRadius: 999 }}>
          <ChevronLeftRoundedIcon sx={{ fontSize: 20 }} />
        </HeaderIconButton>
        <HeaderIconButton size={34} aria-label="Próxima semana" onClick={irParaSemanaSeguinte} sx={{ borderRadius: 999 }}>
          <ChevronRightRoundedIcon sx={{ fontSize: 20 }} />
        </HeaderIconButton>
      </Stack>

      <Stack direction="row" spacing={0.75}>
        {semana.map((iso) => {
          const selecionado = iso === dia;
          const ehDeHoje = iso === hoje;
          const total = contagemPorDia[iso] ?? 0;
          const corPonto = selecionado ? t.onAccent : total >= DIA_CHEIO ? t.accent : t.accentRamp[300];
          return (
            <ButtonBase
              key={iso}
              onClick={() => irParaDia(iso)}
              aria-pressed={selecionado}
              aria-label={`${diaPorExtenso(iso)}${ehDeHoje ? ", hoje" : ""}: ${total === 1 ? "1 atendimento" : `${total} atendimentos`}`}
              sx={{
                flex: 1,
                height: 68,
                flexDirection: "column",
                gap: 0.25,
                borderRadius: `${custom.radius.md + 2}px`,
                backgroundColor: selecionado ? t.accent : t.surface,
                color: selecionado ? t.onAccent : t.text,
                boxShadow: !selecionado && ehDeHoje ? `inset 0 0 0 1.5px ${t.accent}` : "none",
              }}
            >
              <Typography sx={{ fontSize: 10.5, fontWeight: 700, letterSpacing: "0.05em", opacity: selecionado ? 0.85 : 1, color: selecionado ? "inherit" : "text.secondary" }}>
                {diaDaSemanaCurto(iso)}
              </Typography>
              <Typography sx={{ fontSize: 19, fontWeight: 800, lineHeight: 1.1 }}>{numeroDoDia(iso)}</Typography>
              <Stack direction="row" spacing="3px" sx={{ height: 5, alignItems: "center" }}>
                {Array.from({ length: Math.min(total, MAX_PONTOS) }, (_, i) => (
                  <Box key={i} sx={{ width: 4, height: 4, borderRadius: "50%", backgroundColor: corPonto }} />
                ))}
              </Stack>
            </ButtonBase>
          );
        })}
      </Stack>
    </Stack>
  );
}
