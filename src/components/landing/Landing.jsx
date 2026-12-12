"use client";

import Link from "next/link";
import Image from "next/image";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import { styled, alpha, ThemeProvider } from "@mui/material/styles";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import AccountBalanceWalletOutlinedIcon from "@mui/icons-material/AccountBalanceWalletOutlined";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import EventOutlinedIcon from "@mui/icons-material/EventOutlined";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import RemoveRoundedIcon from "@mui/icons-material/RemoveRounded";
import { buildTheme } from "../../theme/theme";
import { tokens, landing, alphas } from "../../theme/tokens";
import { LINK_LISTA_DE_ESPERA } from "../../lib/contato";
import { BrandMark } from "../onboarding/BrandMark";

const t = tokens.light;
const temaClaro = buildTheme("light");
const fonte = "var(--font-landing), 'Nunito', system-ui, sans-serif";

/** Mesma fonte em todo texto da página, sem depender do tema do app. */
const Txt = styled(Typography)({ fontFamily: fonte });

/** Valores em reais: dígitos de largura fixa, para as colunas não "dançarem". */
const numeros = { fontVariantNumeric: "tabular-nums" };

const titulo = {
  fontWeight: 800,
  lineHeight: 1.1,
  letterSpacing: "-0.02em",
  textWrap: "balance",
  fontSize: { xs: 32, md: 52 },
};

/** Largura do conteúdo: 1200px no desktop, margem de 24px no celular. */
function Coluna({ children, sx, component }) {
  return (
    <Box component={component} sx={{ width: "100%", maxWidth: 1280, mx: "auto", px: { xs: 3, md: 5 }, ...sx }}>
      {children}
    </Box>
  );
}

function BotaoListaDeEspera({ tom = "verde", sx }) {
  const escuro = tom === "escuro";
  return (
    <Button
      component="a"
      href={LINK_LISTA_DE_ESPERA}
      target="_blank"
      rel="noopener noreferrer"
      startIcon={<WhatsAppIcon />}
      sx={{
        fontFamily: fonte,
        height: { xs: 64, md: 68 },
        px: 4.5,
        borderRadius: 999,
        fontSize: { xs: 17, md: 19 },
        fontWeight: 800,
        color: escuro ? "#ffffff" : t.onAccent,
        backgroundColor: escuro ? landing.ink : t.accent,
        "&:hover": { backgroundColor: escuro ? "#000000" : t.accentRamp[700] },
        "& .MuiButton-startIcon > *:nth-of-type(1)": { fontSize: 24 },
        "&:focus-visible": { outline: `3px solid ${landing.sun}`, outlineOffset: 3 },
        ...sx,
      }}
    >
      Entrar na lista de espera
    </Button>
  );
}

function Marca() {
  return (
    <Stack direction="row" spacing={1.25} sx={{ alignItems: "center" }}>
      <BrandMark size={36} radius={11} />
      <Txt sx={{ fontWeight: 800, fontSize: 24 }}>Nico</Txt>
    </Stack>
  );
}

function Adesivo({ rotulo, valor, fundo, cor, sx }) {
  return (
    <Box
      sx={{
        position: "absolute",
        px: { xs: 2, md: 2.75 },
        py: { xs: 1.5, md: 2 },
        borderRadius: { xs: "16px", md: "20px" },
        backgroundColor: fundo,
        color: cor,
        boxShadow: t.shadow.lg,
        ...sx,
      }}
    >
      <Txt sx={{ fontWeight: 700, fontSize: { xs: 13, md: 15 }, lineHeight: 1.2 }}>{rotulo}</Txt>
      <Txt sx={{ fontWeight: 800, fontSize: { xs: 24, md: 32 }, lineHeight: 1.2, ...numeros }}>{valor}</Txt>
    </Box>
  );
}

const PERGUNTAS = [
  { icone: AccountBalanceWalletOutlinedIcon, pergunta: "Quanto sobrou este mês?", resposta: "R$ 4.935,50", detalhe: "Já descontados os gastos do seu trabalho." },
  { icone: Inventory2OutlinedIcon, pergunta: "O que está acabando?", resposta: "Cola de cílios", detalhe: "Só 2 unidades. Hora de repor." },
  { icone: EventOutlinedIcon, pergunta: "Quem vem hoje?", resposta: "4 clientes", detalhe: "Com horário, nome e serviço de cada uma." },
];

const PASSOS = [
  { titulo: "Toque no +", texto: "O botão verde fica sempre na tela." },
  { titulo: "Digite o valor", texto: "Escolha se entrou ou saiu e quanto foi." },
  { titulo: "Pronto", texto: "O total do mês se atualiza sozinho." },
];

const DUVIDAS = [
  { pergunta: "Preciso entender de finanças?", resposta: "Não. Você anota o que entrou e o que saiu, e o Nico mostra quanto sobrou." },
  { pergunta: "Funciona no celular?", resposta: "Sim. Abre no navegador e dá para instalar na tela inicial, como um aplicativo." },
  { pergunta: "Quanto vai custar?", resposta: "30 dias grátis. Depois, R$ 29,90 por mês. Quem entrar agora na lista especial paga R$ 19,90 por mês, enquanto mantiver a assinatura." },
  { pergunta: "Meus dados ficam seguros?", resposta: "Cada conta vê só os próprios dados, protegidos por e-mail e senha." },
];

/**
 * Dúvida que abre e fecha sem JavaScript: `<details name="faq">` fecha as
 * outras sozinho, e o teclado e o leitor de tela já a entendem.
 */
function Duvida({ pergunta, resposta, aberta }) {
  return (
    <Box
      component="details"
      name="faq"
      open={aberta}
      sx={{
        borderRadius: { xs: "18px", md: "20px" },
        backgroundColor: t.surface,
        "& > summary": {
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 2,
          px: { xs: 2.5, md: 3.5 },
          py: { xs: 2.25, md: 2.75 },
          cursor: "pointer",
          listStyle: "none",
          borderRadius: "inherit",
          "&::-webkit-details-marker": { display: "none" },
          "&:focus-visible": { outline: `3px solid ${t.accent}`, outlineOffset: 2 },
        },
        "& .icone-menos": { display: "none" },
        "&[open] .icone-menos": { display: "block" },
        "&[open] .icone-mais": { display: "none" },
      }}
    >
      <summary>
        <Txt component="span" sx={{ fontWeight: 700, fontSize: { xs: 17, md: 19 } }}>{pergunta}</Txt>
        <AddRoundedIcon className="icone-mais" sx={{ color: t.accent, flex: "none" }} />
        <RemoveRoundedIcon className="icone-menos" sx={{ color: t.accent, flex: "none" }} />
      </summary>
      <Txt sx={{ px: { xs: 2.5, md: 3.5 }, pb: { xs: 2.25, md: 2.75 }, mt: -0.5, fontSize: { xs: 15, md: 16 }, lineHeight: 1.5, color: t.neutral[700] }}>
        {resposta}
      </Txt>
    </Box>
  );
}

export function Landing() {
  return (
    <ThemeProvider theme={temaClaro}>
      <Box sx={{ minHeight: "100dvh", backgroundColor: landing.soft, color: t.text, fontFamily: fonte }}>
        {/* Cabeçalho */}
        <Coluna sx={{ height: { xs: 72, md: 96 }, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <Marca />
          <Button
            component={Link}
            href="/login"
            sx={{ fontFamily: fonte, height: { xs: 44, md: 48 }, px: { xs: 2.25, md: 3 }, borderRadius: 999, fontWeight: 700, fontSize: { xs: 14, md: 16 }, color: t.text, backgroundColor: t.surface, "&:hover": { backgroundColor: t.neutral[200] } }}
          >
            Já tenho conta
          </Button>
        </Coluna>

        {/* Hero */}
        <Coluna
          component="section"
          sx={{
            display: "flex",
            flexDirection: { xs: "column", md: "row" },
            alignItems: { xs: "stretch", md: "center" },
            justifyContent: "space-between",
            gap: { xs: 3, md: 8 },
            pt: { xs: 2, md: 4 },
            pb: { xs: 6, md: 12 },
          }}
        >
          <Stack spacing={{ xs: 2.5, md: 3.5 }} sx={{ maxWidth: { md: 640 }, flex: { md: "1 1 auto" } }}>
            <Txt component="h1" sx={{ fontWeight: 800, fontSize: { xs: 42, md: 72 }, lineHeight: { xs: 1.06, md: 1.05 }, letterSpacing: { xs: "-0.025em", md: "-0.02em" }, textWrap: "balance" }}>
              Anote o que entrou e o que saiu. O Nico faz a conta.
            </Txt>
            <Txt sx={{ fontSize: { xs: 18, md: 22 }, lineHeight: 1.5, color: t.neutral[700] }}>
              Sem planilha, sem caderno e sem precisar entender de finanças. Você usa pelo celular, no seu tempo.
            </Txt>
            <Stack spacing={1.5} sx={{ alignItems: { xs: "stretch", md: "flex-start" }, pt: { md: 1 } }}>
              <BotaoListaDeEspera />
              <Txt sx={{ fontSize: { xs: 14, md: 15 }, color: t.neutral[700], textAlign: { xs: "center", md: "left" } }}>
                30 dias grátis para testar. Você fala com a gente pelo WhatsApp.
              </Txt>
            </Stack>
          </Stack>

          <Box sx={{ position: "relative", flex: "none", width: { xs: "100%", md: 520 }, height: { xs: 440, md: 600 } }}>
            <Box
              sx={{
                position: "absolute",
                top: 0,
                left: { xs: "50%", md: 100 },
                transform: { xs: "translateX(-50%)", md: "none" },
                width: { xs: 290, md: 420 },
                height: { xs: 400, md: 560 },
                overflow: "hidden",
                borderRadius: { xs: "145px 145px 24px 24px", md: "210px 210px 28px 28px" },
                backgroundColor: t.accentRamp[200],
              }}
            >
              <Image
                src="/landing/estudio.png"
                alt="Lash designer aplicando extensão de cílios em uma cliente, em um estúdio com luz natural"
                fill
                priority
                sizes="(min-width: 900px) 420px, 290px"
                style={{ objectFit: "cover" }}
              />
            </Box>
            <Adesivo rotulo="Hoje entrou" valor="R$ 220,00" fundo={landing.sun} cor={landing.ink} sx={{ left: 0, top: { xs: 262, md: 330 }, transform: "rotate(4deg)" }} />
            <Adesivo rotulo="Sobrou no mês" valor="R$ 4.935,50" fundo={t.accent} cor={t.onAccent} sx={{ right: 0, top: { xs: 352, md: 430 }, transform: "rotate(-3deg)" }} />
          </Box>
        </Coluna>

        {/* Perguntas respondidas */}
        <Box component="section" sx={{ backgroundColor: t.surface }}>
          <Coluna sx={{ py: { xs: 7, md: 12 } }}>
            <Txt component="h2" sx={{ ...titulo, maxWidth: 820 }}>As perguntas que você faz todo mês, já respondidas</Txt>
            <Stack direction={{ xs: "column", md: "row" }} spacing={{ xs: 2.5, md: 3 }} sx={{ mt: { xs: 3, md: 6 } }}>
              {PERGUNTAS.map(({ icone: Icone, pergunta, resposta, detalhe }) => (
                <Stack key={pergunta} spacing={1.5} sx={{ flex: 1, p: { xs: 3, md: 4 }, borderRadius: { xs: "24px", md: "28px" }, backgroundColor: landing.soft }}>
                  <Box sx={{ width: { xs: 48, md: 56 }, height: { xs: 48, md: 56 }, borderRadius: "50%", display: "grid", placeItems: "center", backgroundColor: t.accent, color: t.onAccent }}>
                    <Icone sx={{ fontSize: { xs: 24, md: 28 } }} />
                  </Box>
                  <Txt sx={{ fontWeight: 700, fontSize: { xs: 18, md: 20 } }}>{pergunta}</Txt>
                  <Txt sx={{ fontWeight: 800, fontSize: { xs: 30, md: 34 }, color: t.accent, ...numeros }}>{resposta}</Txt>
                  <Txt sx={{ fontSize: { xs: 15, md: 16 }, color: t.neutral[700] }}>{detalhe}</Txt>
                </Stack>
              ))}
            </Stack>
          </Coluna>
        </Box>

        {/* Passos */}
        <Coluna component="section" sx={{ py: { xs: 7, md: 12 } }}>
          <Txt component="h2" sx={titulo}>Anotar leva poucos toques</Txt>
          <Stack direction={{ xs: "column", md: "row" }} spacing={{ xs: 2, md: 3 }} sx={{ mt: { xs: 3, md: 6 } }}>
            {PASSOS.map((passo, i) => (
              <Stack key={passo.titulo} direction="row" spacing={2.5} sx={{ flex: 1, alignItems: "center", p: { xs: 2.5, md: 3.5 }, borderRadius: { xs: "24px", md: "28px" }, backgroundColor: t.surface }}>
                <Box
                  sx={{
                    flex: "none",
                    width: { xs: 56, md: 72 },
                    height: { xs: 56, md: 72 },
                    borderRadius: "50%",
                    display: "grid",
                    placeItems: "center",
                    backgroundColor: i === 2 ? landing.sun : alpha(t.accent, alphas.wash),
                    color: t.accent,
                  }}
                >
                  <Txt sx={{ fontWeight: 800, fontSize: { xs: 26, md: 32 } }}>{i + 1}</Txt>
                </Box>
                <Box>
                  <Txt sx={{ fontWeight: 800, fontSize: { xs: 19, md: 22 } }}>{passo.titulo}</Txt>
                  <Txt sx={{ fontSize: { xs: 15, md: 16 }, color: t.neutral[700] }}>{passo.texto}</Txt>
                </Box>
              </Stack>
            ))}
          </Stack>
        </Coluna>

        {/* Dúvidas */}
        <Coluna component="section" sx={{ display: "flex", flexDirection: { xs: "column", md: "row" }, gap: { xs: 2.5, md: 8 }, pt: { xs: 1, md: 3 }, pb: { xs: 7, md: 12 } }}>
          <Txt component="h2" sx={{ ...titulo, flex: "none", width: { md: 360 } }}>Ainda tem dúvida?</Txt>
          <Stack spacing={1.5} sx={{ flex: 1 }}>
            {DUVIDAS.map((d, i) => <Duvida key={d.pergunta} {...d} aberta={i === 0} />)}
          </Stack>
        </Coluna>

        {/* Chamada final */}
        <Coluna sx={{ pb: { xs: 6, md: 12 }, px: { xs: 2, md: 5 } }}>
          <Stack
            spacing={2.5}
            sx={{ alignItems: "center", textAlign: "center", px: { xs: 3, md: 6 }, py: { xs: 5, md: 9 }, borderRadius: { xs: "32px", md: "40px" }, backgroundColor: landing.sun, color: landing.ink }}
          >
            <Txt component="h2" sx={{ ...titulo, maxWidth: 760, fontSize: { xs: 30, md: 52 } }}>Quer ser a primeira a saber quando abrir?</Txt>
            <Txt sx={{ fontWeight: 700, fontSize: { xs: 15, md: 16 }, ...numeros }}>
              30 dias grátis. Lista especial: R$ 19,90 por mês, em vez de R$ 29,90.
            </Txt>
            <BotaoListaDeEspera tom="escuro" sx={{ width: { xs: "100%", md: "auto" } }} />
          </Stack>
        </Coluna>

        {/* Rodapé */}
        <Coluna sx={{ display: "flex", flexDirection: { xs: "column", md: "row" }, alignItems: { xs: "flex-start", md: "center" }, justifyContent: "space-between", gap: 1.5, pt: 1, pb: { xs: 4, md: 5 } }}>
          <Marca />
          <Txt sx={{ fontSize: 14, color: t.neutral[700] }}>© 2026 Nico</Txt>
        </Coluna>
      </Box>
    </ThemeProvider>
  );
}
