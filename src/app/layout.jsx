import { Nunito } from "next/font/google";
import { Providers } from "./providers";
import { THEME_COLOR } from "../theme/tokens";
import { RegistrarServiceWorker } from "../components/pwa/RegistrarServiceWorker";

// Uma família só para o app inteiro e para a landing.
const nunito = Nunito({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-app",
  display: "swap",
});

export const metadata = {
  title: "Nico",
  applicationName: "Nico",
  description: "Gestão financeira e operacional para lash designers",
  appleWebApp: { capable: true, title: "Nico", statusBarStyle: "default" },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: THEME_COLOR,
};

export default function RootLayout({ children }) {
  // `suppressHydrationWarning` porque extensões do navegador (tema escuro,
  // tradução) acrescentam classes ao <html> antes de o React hidratar — o erro
  // sumia na aba anônima e num navegador limpo. Vale só para os atributos
  // desta tag: divergência real dentro das páginas continua sendo acusada.
  return (
    <html
      lang="pt-BR"
      className={nunito.variable}
      suppressHydrationWarning
    >
      <body>
        <Providers>
          {children}
        </Providers>
        <RegistrarServiceWorker />
      </body>
    </html>
  );
}
