"use client";

import { useMemo } from "react";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Card from "@mui/material/Card";
import ButtonBase from "@mui/material/ButtonBase";
import EventAvailableRoundedIcon from "@mui/icons-material/EventAvailableRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import { useTheme } from "@mui/material/styles";
import { useAppData } from "../../../context/AppDataProvider";
import { estadoDoBloco, montarDia, proximaDoDia } from "../../../lib/agenda";
import { useAgora } from "../../../lib/useAgora";
import { diaCurtoComSemana } from "../../../lib/periodo";
import { FaixaSemana } from "../agenda/FaixaSemana";
import { ResumoDoDia } from "../agenda/ResumoDoDia";
import { LinhaDoTempo } from "../agenda/LinhaDoTempo";

/**
 * Dia sem atendimento: em vez de uma régua de 10 horas vazia, um convite e o
 * caminho para o próximo atendimento. Sem botão — quem agenda é o (+) (3.6).
 */
function DiaVazio({ passado, proximo, onVerProximo }) {
  const { custom } = useTheme();
  const t = custom.tokens;

  return (
    <Card variant="outlined" sx={{ p: 3, display: "flex", flexDirection: "column", alignItems: "center", gap: 1, textAlign: "center", border: `1.5px dashed ${t.accentRamp[300]}`, backgroundColor: "transparent" }}>
      <Box sx={{ width: 48, height: 48, borderRadius: "50%", display: "grid", placeItems: "center", backgroundColor: t.accentRamp[100], color: t.accent }}>
        <EventAvailableRoundedIcon />
      </Box>
      <Typography sx={{ fontSize: 16, fontWeight: 800 }}>{passado ? "Nenhum atendimento neste dia" : "Livre o dia todo"}</Typography>
      {!passado && (
        <Typography sx={{ fontSize: 13, color: "text.secondary", maxWidth: 260 }}>
          Toque no + para agendar uma cliente neste dia.
        </Typography>
      )}
      {proximo && (
        <ButtonBase
          onClick={onVerProximo}
          sx={{ mt: 1, px: 1.5, py: 1, gap: 1, borderRadius: `${custom.radius.md}px`, backgroundColor: t.surface, width: "100%", justifyContent: "flex-start", textAlign: "left" }}
        >
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography sx={{ fontSize: 11.5, fontWeight: 600, color: "text.secondary" }}>Próximo atendimento</Typography>
            <Typography noWrap sx={{ fontSize: 13.5, fontWeight: 700 }}>
              {diaCurtoComSemana(proximo.date)} · {proximo.hour} · {proximo.name}
            </Typography>
          </Box>
          <ChevronRightRoundedIcon sx={{ color: t.accent }} />
        </ButtonBase>
      )}
    </Card>
  );
}

/**
 * A Agenda: a semana em cima, o dia em escala embaixo.
 *
 * A data mostrada é o `dia` do provider, independente do mês das finanças.
 * Tudo que depende do relógio (linha do "agora", "a concluir", "próxima")
 * espera o `useAgora` montar no cliente.
 */
export function AgendaTab() {
  const {
    money, hoje, dia, ehHoje, agenda, proximoAgendamento,
    openAgenda, openConcluir, irParaDia,
  } = useAppData();
  const agora = useAgora();

  const montado = useMemo(() => montarDia(agenda), [agenda]);
  const relacao = dia < hoje ? "passado" : dia > hoje ? "futuro" : "hoje";

  const proximaId = relacao === "hoje" ? proximaDoDia(montado.blocos, agora) : null;
  const aConcluir = montado.blocos.filter((b) => estadoDoBloco(b, { relacao, agora, proximaId }) === "aConcluir").length;

  return (
    <Stack spacing={1.75}>
      <FaixaSemana />

      {agenda.length === 0 ? (
        <DiaVazio
          passado={relacao === "passado"}
          proximo={proximoAgendamento}
          onVerProximo={() => irParaDia(proximoAgendamento.date)}
        />
      ) : (
        <>
          <ResumoDoDia agenda={agenda} dia={dia} ehHoje={ehHoje} aConcluir={aConcluir} money={money} />
          <LinhaDoTempo
            dia={montado}
            relacao={relacao}
            agora={agora}
            money={money}
            onAbrir={(ag) => openAgenda(ag)}
            onConcluir={openConcluir}
            onEncaixar={(hour) => openAgenda(null, { hour })}
          />
        </>
      )}
    </Stack>
  );
}
