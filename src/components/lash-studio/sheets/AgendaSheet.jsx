"use client";

import { useForm } from "react-hook-form";
import Stack from "@mui/material/Stack";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import PaymentsRoundedIcon from "@mui/icons-material/PaymentsRounded";
import { useTheme, alpha } from "@mui/material/styles";
import { alphas } from "../../../theme/tokens";
import { useAppData } from "../../../context/AppDataProvider";
import { DURATIONS, STATUSES } from "../../../data/dominio";
import { SheetFrame } from "../ui/SheetFrame";
import { FormTextField } from "../ui/form/FormTextField";
import { FormMoneyField } from "../ui/form/FormMoneyField";
import { FormSegmented } from "../ui/form/FormSegmented";
import { FormServicoField } from "../ui/form/FormServicoField";
import { FormOptionGroup } from "../ui/form/FormOptionGroup";

const DUR_OPTIONS = DURATIONS.map((d) => ({ value: d, label: d }));
/**
 * "Concluído" não se escolhe aqui: concluir é o botão "Concluir e receber",
 * que lança a entrada junto. Marcar o status à mão deixaria o atendimento
 * fora da renda sem ninguém perceber. Só aparece para quem já está concluído
 * sem recebimento ("Só concluir"), para poder voltar atrás.
 */
const opcoesDeStatus = (atual) => STATUSES
  .filter((s) => s !== "Concluído" || atual === "Concluído")
  .map((s) => ({ value: s, label: s }));

// `rascunho` é o que a criação já sabe: o dia que estava na tela e, vindo do
// "Encaixar cliente", a hora do horário livre.
const toDefaults = (ag, rascunho, hoje) => (ag
  ? { name: ag.name, service: ag.servicoId, date: ag.date, hour: ag.hour, dur: ag.dur, status: ag.status, value: String(ag.value) }
  : { name: "", service: "", date: rascunho?.date ?? hoje, hour: rascunho?.hour ?? "09:00", dur: "2h", status: "Confirmado", value: "" });

export function AgendaSheet() {
  const { custom } = useTheme();
  const t = custom.tokens;
  const { editing, rascunho, isEdit, saveAgenda, removeAgenda, closeSheet, openConcluir, hoje, salvando, servicos, money } = useAppData();

  const { control, handleSubmit, getValues, setValue } = useForm({ defaultValues: toDefaults(editing, rascunho, hoje) });

  /**
   * Escolher o serviço sugere valor e duração dele — e, como na entrada, nunca
   * por cima do que já estava preenchido por ela.
   *
   * Aqui não há convite para fixar preço: agendamento é previsão, e o preço
   * padrão deve nascer do que foi de fato cobrado.
   */
  function aoTrocarServico(novoId, anteriorId) {
    const anterior = servicos.find((s) => s.id === anteriorId);
    const novo = servicos.find((s) => s.id === novoId);

    const valorAtual = getValues("value");
    const valorVeioDeSugestao = anterior?.precoPadrao != null && valorAtual === String(anterior.precoPadrao);
    if ((!valorAtual || valorVeioDeSugestao) && novo?.precoPadrao != null) {
      setValue("value", String(novo.precoPadrao));
    }

    // A duração nunca está vazia (o formulário abre com "2h"), então o critério
    // é só não sobrescrever uma escolha diferente da sugestão anterior.
    const duracaoAtual = getValues("dur");
    const duracaoVeioDeSugestao = !anterior || duracaoAtual === anterior.duracaoPadrao || duracaoAtual === "2h";
    if (duracaoVeioDeSugestao && novo?.duracaoPadrao) {
      setValue("dur", novo.duracaoPadrao);
    }
  }

  return (
    <SheetFrame title={isEdit ? "Editar agendamento" : "Novo agendamento"} onClose={closeSheet}>
      <FormTextField
        control={control}
        name="name"
        label="Cliente"
        placeholder="Nome da cliente"
        autoFocus
        reserveHelperText
        rules={{ validate: (v) => v.trim().length > 0 || "Informe o nome da cliente." }}
      />

      <FormServicoField
        control={control}
        name="service"
        label="Serviço"
        onAfterChange={aoTrocarServico}
        rules={{ required: "Escolha ou crie um serviço." }}
      />

      <Stack direction="row" spacing={1.5}>
        <FormTextField
          control={control}
          name="date"
          label="Data"
          type="date"
          slotProps={{ inputLabel: { shrink: true } }}
        />
        <FormTextField
          control={control}
          name="hour"
          label="Início"
          type="time"
          slotProps={{ inputLabel: { shrink: true } }}
        />
      </Stack>

      <FormSegmented control={control} name="dur" label="Duração" options={DUR_OPTIONS} />

      <FormMoneyField control={control} name="value" label="Valor do serviço" />

      {/* Recebido, o status não se escolhe mais: ele é a consequência da
          entrada. Para desfazer, exclui-se a entrada em Entradas. */}
      {editing?.recebido ? (
        <Stack direction="row" spacing={1.25} sx={{ alignItems: "center", p: 1.5, borderRadius: `${custom.radius.md}px`, backgroundColor: t.accentRamp[100], color: t.accentRamp[800] }}>
          <CheckCircleRoundedIcon sx={{ fontSize: 20 }} />
          <Typography sx={{ fontSize: 13, fontWeight: 600 }}>
            Concluído · recebido {money(editing.recebido.valor)} via {editing.recebido.metodo}
          </Typography>
        </Stack>
      ) : (
        <>
          <FormOptionGroup control={control} name="status" label="Status" options={opcoesDeStatus(editing?.status)} />
          {/* Sem recebimento ainda: é daqui que se conclui um atendimento curto
              (o bloco de 30min ou 1h não tem espaço para o botão) ou um que
              acabou antes da hora. Alterações não salvas neste sheet se perdem. */}
          {isEdit && (
            <Button
              variant="outlined"
              onClick={() => openConcluir(editing)}
              disabled={salvando}
              startIcon={<PaymentsRoundedIcon />}
              sx={{ fontWeight: 800 }}
            >
              Concluir e receber
            </Button>
          )}
        </>
      )}

      <Stack direction="row" spacing={1.25} sx={{ mt: 0.5 }}>
        {isEdit && (
          <Button
            variant="outlined"
            color="error"
            onClick={removeAgenda}
            disabled={salvando}
            aria-label="Cancelar agendamento"
            sx={{ px: 1.75, borderColor: alpha(t.danger, alphas.border) }}
          >
            <DeleteOutlineRoundedIcon />
          </Button>
        )}
        <Button variant="outlined" onClick={closeSheet} disabled={salvando} sx={{ flex: 1 }}>Cancelar</Button>
        <Button variant="contained" onClick={handleSubmit(saveAgenda)} disabled={salvando} sx={{ flex: 2 }}>
          {salvando ? "Salvando…" : "Salvar agendamento"}
        </Button>
      </Stack>
    </SheetFrame>
  );
}
