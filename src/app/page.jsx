import { Landing } from "../components/landing/Landing";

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
 * sessão ativa direto para /app. A fonte (Nunito) vem do layout raiz.
 */
export default function Home() {
  return <Landing />;
}
