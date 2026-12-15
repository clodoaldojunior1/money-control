"use client";

import { useForm, useWatch } from "react-hook-form";
import Stack from "@mui/material/Stack";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import { useAppData } from "../../../context/AppDataProvider";
import { METHODS } from "../../../data/dominio";
import { duracaoEmMinutos, horaDeMinutos, minutos } from "../../../lib/agenda";
import { diaCurtoComSemana } from "../../../lib/periodo";
import { SheetFrame } from "../ui/SheetFrame";
import { FormServicoField } from "../ui/form/FormServicoField";
import { FormMoneyField } from "../ui/form/FormMoneyField";
import { FormSegmented } from "../ui/form/FormSegmented";

const METHOD_OPTIONS = METHODS.map((m) => ({ value: m, label: m }));

/**
 * Concluir e receber: o atendimento vira entrada num passo só.
 *
 * Abre preenchido com o que a agenda já sabe — serviço e valor do
 * agendamento —, e o que costuma mudar fica à mão: o valor (ela pode cobrar
 * diferente) e a forma de pagamento. A cliente e a data não são campos: vêm
 * do agendamento, e a entrada leva a data **do atendimento** (ver
 * `concluirAgendamento`).
 */
export function ConcluirSheet() {
  const { editing: ag, concluirAtendimento, soConcluir, closeSheet, salvando, money, hoje } = useAppData();

  const { control, handleSubmit } = useForm({
    defaultValues: { service: ag.servicoId, value: String(ag.value), method: "Pix" },
  });
  const valor = Number(useWatch({ control, name: "value" }));

  const ini = minutos(ag.hour);
  const quando = ag.date === hoje ? "hoje" : diaCurtoComSemana(ag.date);

  return (
    <SheetFrame title="Concluir e receber" onClose={closeSheet}>
      <Typography sx={{ fontSize: 13, color: "text.secondary", mt: -1.25 }}>
        {ag.name} · {quando}, {horaDeMinutos(ini)} – {horaDeMinutos(ini + duracaoEmMinutos(ag.dur))}
      </Typography>

      <FormMoneyField
        control={control}
        name="value"
        label="Valor recebido"
        size="lg"
        rules={{
          required: "Informe um valor maior que zero.",
          validate: (v) => parseFloat(v) > 0 || "Informe um valor maior que zero.",
        }}
      />

      <FormServicoField
        control={control}
        name="service"
        label="Serviço realizado"
        rules={{ required: "Escolha ou crie um serviço." }}
      />

      <FormSegmented control={control} name="method" label="Forma de pagamento" options={METHOD_OPTIONS} />

      <Stack spacing={0.5} sx={{ pt: 0.5 }}>
        <Button
          variant="contained"
          onClick={handleSubmit(concluirAtendimento)}
          disabled={salvando}
          startIcon={<CheckRoundedIcon />}
          sx={{ py: 1.4, fontWeight: 800 }}
        >
          {salvando ? "Salvando…" : `Registrar ${Number.isFinite(valor) && valor > 0 ? money(valor) : "recebimento"}`}
        </Button>
        <Button onClick={soConcluir} disabled={salvando} sx={{ color: "text.secondary", fontWeight: 700 }}>
          Só concluir, sem registrar recebimento
        </Button>
      </Stack>
    </SheetFrame>
  );
}
