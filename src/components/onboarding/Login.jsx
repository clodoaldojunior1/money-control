"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import Alert from "@mui/material/Alert";
import { PublicShell } from "./PublicShell";
import { BrandMark } from "./BrandMark";
import { FormTextField } from "../lash-studio/ui/form/FormTextField";
import { FormPasswordField } from "../lash-studio/ui/form/FormPasswordField";
import { entrar as autenticar } from "../../actions/sessao";

const EMAIL_VALIDO = /\S+@\S+\.\S+/;

export function Login() {
  const router = useRouter();

  const { control, handleSubmit } = useForm({
    defaultValues: { email: "", senha: "" },
  });

  const [erro, setErro] = useState(null);
  const [entrando, iniciarTransicao] = useTransition();

  /**
   * O `signIn` roda no servidor e devolve `{ erro }` em vez de redirecionar
   * sozinho: navegação a partir da action tiraria o controle daqui, e a
   * mensagem de credencial errada precisa aparecer **nesta** tela.
   *
   * `router.refresh()` antes do push é o que faz o middleware enxergar o
   * cookie recém-criado — sem ele a navegação usaria o cache anterior, ainda
   * sem sessão, e voltaria para cá.
   */
  const entrar = (valores) => {
    setErro(null);
    iniciarTransicao(async () => {
      const r = await autenticar({ email: valores.email, senha: valores.senha });
      if (r?.erro) {
        setErro(r.erro);
        return;
      }
      router.refresh();
      router.push("/app");
    });
  };

  return (
    <PublicShell>
      <Stack sx={{ flex: 1, justifyContent: "center", px: 3, pb: 4.25 }}>
        <Box
          component={Link}
          href="/"
          aria-label="Voltar para a página inicial do Nico"
          sx={{ mb: 2.5, display: "block", width: "fit-content", borderRadius: "15px", "&:focus-visible": { outline: "3px solid currentColor", outlineOffset: 3 } }}
        >
          <BrandMark size={52} radius={15} />
        </Box>

        <Typography component="h1" sx={{ fontFamily: "var(--font-heading)", fontWeight: 600, fontSize: 30, lineHeight: 1.15 }}>
          Bem-vinda de volta
        </Typography>
        <Typography sx={{ fontSize: 14, lineHeight: 1.55, color: "text.secondary", mt: 1, mb: 3.25 }}>
          Entre para ver o resumo do seu mês.
        </Typography>

        <Stack spacing={2}>
          {erro && <Alert severity="error" sx={{ fontSize: 13 }}>{erro}</Alert>}

          <FormTextField
            control={control}
            name="email"
            label="E-mail"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="voce@studio.com"
            reserveHelperText
            rules={{
              required: "Informe seu e-mail.",
              pattern: { value: EMAIL_VALIDO, message: "E-mail inválido." },
            }}
          />

          <FormPasswordField
            control={control}
            name="senha"
            label="Senha"
            autoComplete="current-password"
            placeholder="••••••••"
            rules={{
              required: "Informe sua senha.",
              minLength: { value: 6, message: "A senha tem no mínimo 6 caracteres." },
            }}
          />

          <Button variant="contained" onClick={handleSubmit(entrar)} disabled={entrando} sx={{ py: 1.9, fontSize: 15 }}>
            {entrando ? "Entrando…" : "Entrar"}
          </Button>
        </Stack>
      </Stack>
    </PublicShell>
  );
}
