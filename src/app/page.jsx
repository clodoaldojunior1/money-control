import { Nunito } from "next/font/google";
import { Landing } from "../components/landing/Landing";

// Só a landing usa a Nunito; o app segue com Instrument Sans e Plus Jakarta.
const nunito = Nunito({
  subsets: ["latin"],
  weight: ["400", "600", "700", "800"],
  variable: "--font-landing",
  display: "swap",
});

export const metadata = {
  title: "Nico: saiba quanto sobrou no mês, sem planilha",
  description:
    "Anote o que entrou e o que saiu, e o Nico faz a conta. Controle financeiro, estoque e agenda para quem atende por conta própria. 30 dias grátis.",
  openGraph: {
    title: "Nico: saiba quanto sobrou no mês, sem planilha",
    description: "Controle financeiro, estoque e agenda para quem atende por conta própria. 30 dias grátis.",
    locale: "pt_BR",
    type: "website",
  },
};

/**
 * "/" é a landing pública. Quem já entrou nunca a vê: o `proxy.js` manda a
 * sessão ativa direto para /app.
 */
export default function Home() {
  return (
    <div className={nunito.variable}>
      <Landing />
    </div>
  );
}
