import localFont from "next/font/local";
import { Providers } from "./providers";
import { THEME_COLOR } from "../theme/tokens";
import { RegistrarServiceWorker } from "../components/pwa/RegistrarServiceWorker";

// Uma família só para o app inteiro e para a landing. O arquivo mora no
// repositório (subconjunto latin, variável de 400 a 800, o mesmo que o Google
// Fonts serve) porque baixá-lo no meio do build já derrubou um deploy de
// produção. Licença OFL ao lado.
const nunito = localFont({
  src: "./fonts/nunito-latin.woff2",
  weight: "400 800",
  style: "normal",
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
