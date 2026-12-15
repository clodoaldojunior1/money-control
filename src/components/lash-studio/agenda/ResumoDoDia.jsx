"use client";

import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Card from "@mui/material/Card";
import { useTheme } from "@mui/material/styles";
import { duracaoEmMinutos, duracaoLegivel } from "../../../lib/agenda";
import { diaCurtoComSemana } from "../../../lib/periodo";

const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

/**
 * Quanto do dia já virou dinheiro.
 *
 * **Recebido** é a soma das entradas ligadas aos atendimentos do dia (5.x), e
 * não a soma dos concluídos: ela pode receber um valor diferente do
 * agendado, e o número grande tem que ser o que entrou de fato.
 *
 * `aConcluir` vem de fora porque depende do relógio (`useAgora`); sem ele a
 * linha simplesmente não fala disso.
 */
export function ResumoDoDia({ agenda, dia, ehHoje, aConcluir, money }) {
  const { custom } = useTheme();
  const t = custom.tokens;

  const previsto = agenda.reduce((s, a) => s + a.value, 0);
  const recebido = agenda.reduce((s, a) => s + (a.recebido?.valor ?? 0), 0);
  const ocupado = agenda.reduce((s, a) => s + duracaoEmMinutos(a.dur), 0);
  const progresso = previsto > 0 ? Math.min(1, recebido / previsto) : 0;

  const partes = [plural(agenda.length, "atendimento", "atendimentos"), `${duracaoLegivel(ocupado)} ${ocupado <= 60 ? "ocupada" : "ocupadas"}`];
  if (aConcluir > 0) partes.push(ehHoje ? `${aConcluir} a concluir` : plural(aConcluir, "não concluído", "não concluídos"));

  return (
    <Card sx={{ p: 2, display: "flex", flexDirection: "column", gap: 1.25, border: "none" }} variant="outlined">
      <Stack direction="row" sx={{ alignItems: "flex-end", justifyContent: "space-between" }}>
        <Box>
          <Typography sx={{ fontSize: 12, fontWeight: 600, color: "text.secondary" }}>
            Recebido · {ehHoje ? `hoje, ${diaCurtoComSemana(dia).split(", ")[1]}` : diaCurtoComSemana(dia)}
          </Typography>
          <Typography sx={{ fontSize: 24, fontWeight: 800, lineHeight: 1.15 }}>{money(recebido)}</Typography>
        </Box>
        <Box sx={{ textAlign: "right" }}>
          <Typography sx={{ fontSize: 12, fontWeight: 600, color: "text.secondary" }}>Previsto no dia</Typography>
          <Typography sx={{ fontSize: 16, fontWeight: 700, lineHeight: 1.3 }}>{money(previsto)}</Typography>
        </Box>
      </Stack>
      <Box
        role="progressbar"
        aria-label="Recebido do previsto"
        aria-valuenow={Math.round(progresso * 100)}
        aria-valuemin={0}
        aria-valuemax={100}
        sx={{ height: 6, borderRadius: 999, backgroundColor: t.accentRamp[100], overflow: "hidden" }}
      >
        <Box sx={{ height: "100%", width: `${progresso * 100}%`, borderRadius: 999, backgroundColor: t.accent }} />
      </Box>
      <Typography sx={{ fontSize: 12, color: "text.secondary" }}>{partes.join(" · ")}</Typography>
    </Card>
  );
}
