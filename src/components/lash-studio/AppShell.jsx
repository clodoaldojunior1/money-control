"use client";

import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Drawer from "@mui/material/Drawer";
import Fab from "@mui/material/Fab";
import Snackbar from "@mui/material/Snackbar";
import Button from "@mui/material/Button";
import Avatar from "@mui/material/Avatar";
import BottomNavigation from "@mui/material/BottomNavigation";
import BottomNavigationAction from "@mui/material/BottomNavigationAction";
import { useTheme, alpha } from "@mui/material/styles";
import { alphas } from "../../theme/tokens";
import { diaPorExtenso } from "../../lib/periodo";

import MenuRoundedIcon from "@mui/icons-material/MenuRounded";
import LightModeRoundedIcon from "@mui/icons-material/LightModeRounded";
import DarkModeRoundedIcon from "@mui/icons-material/DarkModeRounded";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import LogoutRoundedIcon from "@mui/icons-material/LogoutRounded";
import RestartAltRoundedIcon from "@mui/icons-material/RestartAltRounded";
import HomeRoundedIcon from "@mui/icons-material/HomeRounded";
import ReceiptLongRoundedIcon from "@mui/icons-material/ReceiptLongRounded";
import EventRoundedIcon from "@mui/icons-material/EventRounded";
import TrendingUpRoundedIcon from "@mui/icons-material/TrendingUpRounded";
import Inventory2RoundedIcon from "@mui/icons-material/Inventory2Rounded";
import SettingsRoundedIcon from "@mui/icons-material/SettingsRounded";

import { useColorMode } from "../../context/ColorModeProvider";
import { useAppData } from "../../context/AppDataProvider";
import { HeaderIconButton } from "./ui/HeaderIconButton";

import { HomeTab } from "./tabs/HomeTab";
import { GastosTab } from "./tabs/GastosTab";
import { AgendaTab } from "./tabs/AgendaTab";
import { EntradasTab } from "./tabs/EntradasTab";
import { MateriaisTab } from "./tabs/MateriaisTab";
import { ConfigTab } from "./tabs/ConfigTab";

import { GastoSheet } from "./sheets/GastoSheet";
import { MovimentacaoSheet } from "./sheets/MovimentacaoSheet";
import { ConcluirSheet } from "./sheets/ConcluirSheet";
import { AgendaSheet } from "./sheets/AgendaSheet";
import { EntradaSheet } from "./sheets/EntradaSheet";
import { MaterialSheet } from "./sheets/MaterialSheet";

const TABS = [
  { value: "home", label: "Início", icon: HomeRoundedIcon },
  { value: "entradas", label: "Entradas", icon: TrendingUpRoundedIcon },
  { value: "gastos", label: "Gastos", icon: ReceiptLongRoundedIcon },
  { value: "materiais", label: "Materiais", icon: Inventory2RoundedIcon },
  { value: "agenda", label: "Agenda", icon: EventRoundedIcon },
];

// Chaveado pelo tipo de sheet (não pela aba) para não divergir do
// SHEET_POR_ABA que define a ação no AppDataProvider.
const FAB_LABEL = {
  movimentacao: "Nova movimentação",
  entrada: "Registrar entrada",
  gasto: "Adicionar gasto",
  material: "Novo material",
  agenda: "Agendar cliente",
};

export const LARGURA_APP = 480;

const TAB_COMPONENTS = {
  home: HomeTab,
  gastos: GastosTab,
  agenda: AgendaTab,
  entradas: EntradasTab,
  materiais: MateriaisTab,
  // Só pelo drawer: não ocupa lugar na barra de baixo, que é do dia a dia.
  config: ConfigTab,
};

const SHEET_COMPONENTS = {
  movimentacao: MovimentacaoSheet,
  gasto: GastoSheet,
  agenda: AgendaSheet,
  // Não tem FAB: só se abre pelo "Concluir e receber" de um bloco da Agenda.
  concluir: ConcluirSheet,
  entrada: EntradaSheet,
  material: MaterialSheet,
};

/** "Nicole Ramos" → "Nicole". O cabeçalho cumprimenta, não identifica. */
const primeiroNome = (nome) => nome.trim().split(" ")[0];

export function AppShell() {
  const { custom } = useTheme();
  const t = custom.tokens;
  const { isDark, toggleColorMode } = useColorMode();
  const {
    tab, setTab, sheet, closeSheet, drawerOpen, openDrawer, closeDrawer,
    openContextualSheet, contextualSheet, snack, undo, hoje,
    restaurarExemplo, salvando, conta, sairDaConta,
  } = useAppData();

  const TabComponent = TAB_COMPONENTS[tab] ?? HomeTab;
  const SheetComponent = sheet ? SHEET_COMPONENTS[sheet] : null;
  const fabLabel = FAB_LABEL[contextualSheet];

  return (
    <Box sx={{ minHeight: "100dvh", backgroundColor: t.pageBg, display: "flex", justifyContent: "center" }}>
      <Box
        sx={{
          position: "relative",
          width: "100%",
          maxWidth: LARGURA_APP,
          minHeight: "100dvh",
          display: "flex",
          flexDirection: "column",
          backgroundColor: t.bg,
          color: t.text,
          boxShadow: { xs: "none", sm: t.shadow.lg },
        }}
      >
        {/* Top bar */}
        <Stack direction="row" spacing={1.25} sx={{ alignItems: "center", px: 2.75, pt: 2.25, pb: 1.5 }}>
          <HeaderIconButton aria-label="Abrir menu" onClick={openDrawer}>
            <MenuRoundedIcon sx={{ fontSize: 19 }} />
          </HeaderIconButton>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography sx={{ fontSize: 11, letterSpacing: "0.09em", textTransform: "uppercase", color: t.accent, minHeight: 17 }}>
              {hoje ? diaPorExtenso(hoje) : ""}
            </Typography>
            <Typography sx={{ fontFamily: "var(--font-app)", fontWeight: 700, fontSize: 20, lineHeight: 1.15 }}>
              Olá, {primeiroNome(conta.nome)}
            </Typography>
          </Box>
          <HeaderIconButton aria-label="Alternar tema" onClick={toggleColorMode}>
            {isDark ? <LightModeRoundedIcon sx={{ fontSize: 18 }} /> : <DarkModeRoundedIcon sx={{ fontSize: 18 }} />}
          </HeaderIconButton>
        </Stack>

        {/* Content */}
        {/* A página rola no documento; nav e FAB são fixos, então o padding
            inferior reserva o espaço deles. */}
        <Box sx={{ flex: 1, px: 2.75, pb: 20 }}>
          <TabComponent />
        </Box>

        {/* FAB — fixo na viewport, mas alinhado à direita do container
            centralizado. O wrapper não captura cliques; só o botão. Some nas
            abas sem nada a lançar (Configurações). */}
        {fabLabel && <Box
          sx={{
            position: "fixed",
            bottom: 88,
            left: "50%",
            transform: "translateX(-50%)",
            width: "100%",
            maxWidth: LARGURA_APP,
            px: 2.5,
            display: "flex",
            justifyContent: "flex-end",
            pointerEvents: "none",
            zIndex: (theme) => theme.zIndex.appBar + 1,
          }}
        >
          <Fab
            color="primary"
            aria-label={fabLabel}
            title={fabLabel}
            onClick={openContextualSheet}
            sx={{ pointerEvents: "auto" }}
          >
            <AddRoundedIcon />
          </Fab>
        </Box>}

        {/* Bottom nav — também fixa, para não sumir ao rolar listas longas */}
        <Box
          sx={{
            position: "fixed",
            bottom: 0,
            left: "50%",
            transform: "translateX(-50%)",
            width: "100%",
            maxWidth: LARGURA_APP,
            zIndex: (theme) => theme.zIndex.appBar,
            borderTop: `1px solid ${t.divider}`,
            backgroundColor: alpha(t.bg, alphas.veil),
            backdropFilter: "blur(14px)",
          }}
        >
          <BottomNavigation
            value={tab}
            onChange={(_, next) => setTab(next)}
            showLabels
            sx={{ height: 64 }}
          >
            {TABS.map(({ value, label, icon: Icon }) => (
              <BottomNavigationAction key={value} value={value} label={label} icon={<Icon sx={{ fontSize: 21 }} />} />
            ))}
          </BottomNavigation>
        </Box>

        {/* Nav drawer */}
        <Drawer anchor="left" open={drawerOpen} onClose={closeDrawer} slotProps={{ paper: { sx: { width: 296 } } }}>
          <Stack sx={{ height: "100%", p: 2.25, pt: 6.5 }}>
            <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", pb: 2.25 }}>
              <Avatar sx={{ width: 46, height: 46, bgcolor: t.accent, color: t.onAccent, fontFamily: "var(--font-app)", fontWeight: 700 }}>
                {conta.nome.trim()[0]?.toUpperCase()}
              </Avatar>
              <Box sx={{ minWidth: 0 }}>
                <Typography sx={{ fontFamily: "var(--font-app)", fontWeight: 600, fontSize: 16 }}>{conta.nome}</Typography>
                {conta.studio && (
                  <Typography sx={{ fontSize: 11.5, color: "text.secondary" }}>{conta.studio}</Typography>
                )}
              </Box>
            </Stack>
            <Box sx={{ height: "1px", backgroundColor: t.divider, mb: 1.5 }} />

            {/* As cinco abas do dia a dia estão na barra de baixo; o drawer só
                guarda o que não cabe nela. */}
            <Stack component="nav" spacing={0.5}>
              <Button
                onClick={() => { setTab("config"); closeDrawer(); }}
                startIcon={<SettingsRoundedIcon sx={{ fontSize: 20 }} />}
                sx={{
                  justifyContent: "flex-start", gap: 0.5, px: 1.75, py: 1.25,
                  color: tab === "config" ? t.accent : t.text,
                  backgroundColor: tab === "config" ? alpha(t.accent, alphas.wash) : "transparent",
                }}
              >
                <Box component="span" sx={{ flex: 1, textAlign: "left" }}>Configurações</Box>
              </Button>
            </Stack>

            <Box sx={{ mt: "auto", display: "flex", flexDirection: "column", gap: 1 }}>
              <Box sx={{ height: "1px", backgroundColor: t.divider }} />
              {/* Só em desenvolvimento: apaga e regrava a conta inteira, e em
                  produção os dados são reais (ver `src/actions/conta.js`, que
                  recusa também do lado do servidor). A comparação fica escrita
                  aqui, e não importada, para o build substituir `NODE_ENV` e
                  cortar o botão do bundle de produção. */}
              {process.env.NODE_ENV !== "production" && (
                <Button
                  onClick={restaurarExemplo}
                  disabled={salvando}
                  startIcon={<RestartAltRoundedIcon sx={{ fontSize: 19 }} />}
                  sx={{ justifyContent: "flex-start", px: 1.75, py: 1.25, color: t.text }}
                >
                  <Box component="span" sx={{ flex: 1, textAlign: "left" }}>
                    {salvando ? "Restaurando…" : "Restaurar dados de exemplo"}
                  </Box>
                </Button>
              )}
              {/* `sairDaConta` encerra a sessão (Server Action) e redireciona
                  para /login; sem rede, avisa em vez de falhar calada. */}
              <Button
                onClick={sairDaConta}
                startIcon={<LogoutRoundedIcon sx={{ fontSize: 19 }} />}
                sx={{ justifyContent: "flex-start", px: 1.75, py: 1.25, color: t.neutral[600] }}
              >
                Sair
              </Button>
            </Box>
          </Stack>
        </Drawer>

        {/* Bottom sheet */}
        <Drawer
          anchor="bottom"
          open={!!sheet}
          onClose={closeSheet}
          slotProps={{ paper: { sx: { borderRadius: "28px 28px 0 0", maxHeight: "88%", maxWidth: LARGURA_APP, mx: "auto" } } }}
        >
          {SheetComponent && <SheetComponent />}
        </Drawer>

        {/* Undo snackbar */}
        <Snackbar
          open={!!snack}
          message={
            <Stack direction="row" spacing={1.25} sx={{ alignItems: "center" }}>
              <CheckRoundedIcon sx={{ fontSize: 18 }} />
              <span>{snack?.text}</span>
            </Stack>
          }
          action={
            snack?.undo && (
              <Button color="inherit" size="small" onClick={undo} sx={{ fontWeight: 600 }}>
                Desfazer
              </Button>
            )
          }
          anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
          sx={{
            position: "fixed", bottom: 88,
            left: "50%", right: "auto",
            transform: "translateX(-50%)",
            width: "100%", maxWidth: LARGURA_APP - 36,
            "& .MuiSnackbarContent-root": {
              width: "100%", borderRadius: 22,
              backgroundColor: t.inverseSurface, color: t.onInverseSurface,
            },
          }}
        />
      </Box>
    </Box>
  );
}
