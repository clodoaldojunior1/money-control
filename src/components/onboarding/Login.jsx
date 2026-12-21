"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import Alert from "@mui/material/Alert";
import { alpha, ThemeProvider } from "@mui/material/styles";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import { BrandMark } from "./BrandMark";
import { FormTextField } from "../lash-studio/ui/form/FormTextField";
import { FormPasswordField } from "../lash-studio/ui/form/FormPasswordField";
import { entrar as autenticar } from "../../actions/sessao";
import { buildTheme } from "../../theme/theme";
import { tokens, landing } from "../../theme/tokens";
import { LINK_LISTA_DE_ESPERA } from "../../lib/contato";

const EMAIL_VALIDO = /\S+@\S+\.\S+/;

// Como a landing: a porta de entrada é sempre clara, com a identidade do Nico.
const t = tokens.light;
const temaClaro = buildTheme("light");
const numeros = { fontVariantNumeric: "tabular-nums" };

/** Etiqueta inclinada sobre a foto: o app mostrando um dado real. */
function Adesivo({ rotulo, valor, fundo, cor, escala = 1, sx }) {
  return (
    <Box
      sx={{
        position: "absolute",
        px: `${16 * escala}px`,
        py: `${12 * escala}px`,
        borderRadius: `${16 * escala}px`,
        backgroundColor: fundo,
        color: cor,
        boxShadow: t.shadow.lg,
        ...sx,
      }}
    >
      <Typography sx={{ fontWeight: 700, fontSize: 13 * escala, lineHeight: 1.2, color: "inherit" }}>{rotulo}</Typography>
      <Typography sx={{ fontWeight: 800, fontSize: 24 * escala, lineHeight: 1.2, color: "inherit", ...numeros }}>{valor}</Typography>
    </Box>
  );
}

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

  const decoracao = alpha(t.onAccent, 0.06);

  return (
    <ThemeProvider theme={temaClaro}>
      <Box
        sx={{
          minHeight: "100dvh",
          display: "flex",
          flexDirection: { xs: "column", md: "row" },
          backgroundColor: { xs: t.accent, md: landing.soft },
          color: t.text,
        }}
      >
        {/* Identidade: topo verde no celular, painel lateral no desktop */}
        <Box
          sx={{
            position: "relative",
            overflow: "hidden",
            flexShrink: 0,
            width: { md: "50%" },
            height: { xs: 232, md: "auto" },
            minHeight: { md: "100dvh" },
            backgroundColor: t.accent,
            color: t.onAccent,
          }}
        >
          <Box sx={{ position: "absolute", width: { xs: 360, md: 640 }, height: { xs: 360, md: 640 }, borderRadius: "50%", backgroundColor: decoracao, top: { xs: -150, md: -220 }, left: { xs: -120, md: -200 } }} />
          <Box sx={{ position: "absolute", width: { xs: 260, md: 520 }, height: { xs: 260, md: 520 }, borderRadius: "50%", backgroundColor: decoracao, top: { xs: 120, md: "auto" }, bottom: { md: -160 }, right: { xs: -130, md: -120 } }} />

          <Box sx={{ position: "relative", p: { xs: 3, md: 7 }, pt: { xs: 3.5, md: 6 } }}>
            <Box
              component={Link}
              href="/"
              aria-label="Voltar para a página inicial do Nico"
              sx={{ display: "inline-flex", alignItems: "center", gap: 1.25, color: "inherit", textDecoration: "none", borderRadius: "12px", "&:focus-visible": { outline: "3px solid currentColor", outlineOffset: 4 } }}
            >
              <BrandMark size={40} radius={12} onAccent />
              <Typography sx={{ fontWeight: 800, fontSize: { xs: 24, md: 28 }, color: "inherit" }}>Nico</Typography>
            </Box>

            <Typography
              component="h1"
              sx={{ display: { xs: "block", md: "none" }, mt: 2.5, maxWidth: 210, fontWeight: 800, fontSize: 32, lineHeight: 1.08, letterSpacing: "-0.025em", color: "inherit" }}
            >
              Que bom ter você de volta
            </Typography>
            <Typography
              sx={{ display: { xs: "none", md: "block" }, mt: 8, maxWidth: 560, fontWeight: 800, fontSize: 46, lineHeight: 1.06, letterSpacing: "-0.02em", color: "inherit" }}
            >
              Anote o que entrou e o que saiu. O Nico faz a conta.
            </Typography>
          </Box>

          {/* Foto em arco, a mesma da landing */}
          <Box
            sx={{
              position: "absolute",
              overflow: "hidden",
              top: { xs: 24, md: "auto" },
              right: { xs: 24, md: "auto" },
              bottom: { md: 0 },
              left: { md: 210 },
              width: { xs: 104, md: 300 },
              height: { xs: 164, md: "min(550px, 58dvh)" },
              borderRadius: { xs: "52px 52px 16px 16px", md: "150px 150px 0 0" },
            }}
          >
            <Image src="/landing/estudio.png" alt="" fill priority sizes="(min-width: 900px) 300px, 104px" style={{ objectFit: "cover" }} />
          </Box>

          <Adesivo
            rotulo="Hoje na agenda"
            valor="4 clientes"
            fundo={landing.sun}
            cor={landing.ink}
            escala={0.62}
            sx={{ display: { xs: "block", md: "none" }, left: 196, top: 150, transform: "rotate(-4deg)" }}
          />
          <Box sx={{ display: { xs: "none", md: "block" } }}>
            <Adesivo rotulo="Hoje entrou" valor="R$ 220,00" fundo={landing.sun} cor={landing.ink} sx={{ left: 64, bottom: "22%", transform: "rotate(4deg)" }} />
            <Adesivo rotulo="Hoje na agenda" valor="4 clientes" fundo={t.surface} cor={t.text} sx={{ left: 440, bottom: "10%", transform: "rotate(-3deg)" }} />
          </Box>
        </Box>

        {/* Formulário: folha no celular, cartão no desktop */}
        <Box
          sx={{
            position: "relative",
            flex: 1,
            display: "flex",
            justifyContent: "center",
            alignItems: { md: "center" },
            mt: { xs: -4, md: 0 },
            px: { xs: 3, md: 0 },
            pt: { xs: 3.5, md: 0 },
            pb: { xs: 4, md: 0 },
            borderRadius: { xs: "32px 32px 0 0", md: 0 },
            backgroundColor: { xs: t.bg, md: "transparent" },
          }}
        >
          <Stack
            spacing={2.5}
            sx={{
              width: "100%",
              maxWidth: { xs: 480, md: 480 },
              p: { md: 5 },
              borderRadius: { md: "32px" },
              backgroundColor: { md: t.surface },
              boxShadow: { md: t.shadow.lg },
            }}
          >
            <Box
              component={Link}
              href="/"
              sx={{ display: { xs: "none", md: "inline-flex" }, alignItems: "center", gap: 1, width: "fit-content", color: "text.secondary", textDecoration: "none", fontSize: 14, fontWeight: 700, "&:hover": { color: t.text } }}
            >
              <ArrowBackRoundedIcon sx={{ fontSize: 18 }} />
              Voltar ao início
            </Box>

            <Stack spacing={1}>
              <Typography component="h1" sx={{ display: { xs: "none", md: "block" }, fontWeight: 800, fontSize: 34, lineHeight: 1.15, letterSpacing: "-0.02em" }}>
                Bem-vinda de volta
              </Typography>
              <Typography sx={{ fontSize: 16, lineHeight: 1.5, color: "text.secondary" }}>
                Entre para organizar seu dia e ser mais produtiva.
              </Typography>
            </Stack>

            {erro && <Alert severity="error" sx={{ fontSize: 13 }}>{erro}</Alert>}

            {/* Um <form> de verdade: Enter em qualquer campo envia, como em todo
                login, e o gerenciador de senhas do navegador reconhece a tela. */}
            <Stack component="form" noValidate spacing={2.5} onSubmit={handleSubmit(entrar)}>
              <Stack spacing={1}>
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
              </Stack>

              <Button
                type="submit"
                variant="contained"
                disabled={entrando}
                sx={{ py: 1.9, fontSize: 17, fontWeight: 800, borderRadius: 999 }}
              >
                {entrando ? "Entrando…" : "Entrar"}
              </Button>
            </Stack>

            <Typography sx={{ textAlign: "center", fontSize: 15, color: "text.secondary" }}>
              Ainda não tem conta?{" "}
              <Box
                component="a"
                href={LINK_LISTA_DE_ESPERA}
                target="_blank"
                rel="noopener noreferrer"
                sx={{ color: t.accent, fontWeight: 800, textDecoration: "none", "&:hover": { textDecoration: "underline" } }}
              >
                Entrar na lista de espera
              </Box>
            </Typography>
          </Stack>
        </Box>
      </Box>
    </ThemeProvider>
  );
}
