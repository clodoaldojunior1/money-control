import { redirect } from "next/navigation";

/**
 * O app é de uma conta só, então não há landing: "/" é uma porta. Quem decide
 * é o `proxy.js` (logada → /app, deslogada → /login). Este redirect só vale se
 * o proxy não rodar, e ainda assim o `requireUser()` de /app manda para o login.
 */
export default function Raiz() {
  redirect("/app");
}
