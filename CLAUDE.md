# money-control (Nico)

PWA de gestão financeira para lash designers: entradas, gastos, materiais e agenda.

**A arquitetura completa, as decisões e o roadmap estão em
[`.claude/ARCHITECTURE.md`](.claude/ARCHITECTURE.md) — leia antes de mexer na
estrutura.**

## Essencial

- **Yarn**, não npm: `yarn dev`, `yarn lint`, `yarn build`
- **Node 24**, fixo em `engines` e no `.nvmrc`, igual ao da Vercel. Localmente
  o fnm troca sozinho ao entrar na pasta; o Yarn recusa instalar em outra versão
- **JavaScript**, não TypeScript (decisão explícita do projeto)
- **MUI v9** para tudo. O design system vive em `src/theme/` — cor nova entra em
  `tokens.js`, nunca hex solto no componente. Hoje não há **nenhum** literal de
  cor fora de `tokens.js`; transparência se faz com `alpha(token, alphas.x)`,
  nunca concatenando sufixo hex
- Estado global em `src/context/AppDataProvider.jsx`, consumido via `useAppData()`.
  Ele **recebe os dados do servidor** pela prop `dados` e não os copia para
  estado — quem guarda é o servidor (5.5)
- **Formulários com React Hook Form**, dentro de cada sheet (o provider não
  guarda estado de formulário). Componentes MUI se ligam via os wrappers em
  `src/components/lash-studio/ui/form/`
- **Período é a unidade de escopo**: `periodo` (`"2026-08"`) no provider recorta
  entradas, gastos e totais; a Agenda é do dia. A data do cliente vem do
  `useHoje()` — **nunca** `new Date()` durante o render (o HTML vem do
  servidor, e a data dele divergiria da do cliente na hidratação)
- **Backend: Next fullstack** — Server Components leem, **Server Actions**
  escrevem, Postgres na Neon via Prisma, Auth.js v5 no login. Isto **substitui**
  o plano anterior de API NestJS; SWR foi descartado antes de entrar (não
  instale). Ver seção 6.1 do ARCHITECTURE
- **O banco é a fonte da verdade e o app lê dele.** `src/server/leitura.js` é a
  **única** borda de conversão (Decimal → Number, Date → `"YYYY-MM-DD"`,
  derivados) — é por isso que ligar o banco não mudou nenhum componente.
  Não existe mais `localStorage`
- **Escrita: Server Actions** em `src/actions/`. Cada ação é escopada por
  `{ id, userId }` (nunca só o id), valida no servidor — endpoint não confia
  no formulário — e termina em `revalidatePath("/app")`. Erro volta como
  `{ erro }`, vira toast e mantém o sheet aberto. Ver 5.4 do ARCHITECTURE
- **O provider não guarda os dados.** Ele lê `dados` da prop, porque é o
  `revalidatePath` que traz a versão nova; guardar em `useState` congelaria a
  tela. Desfazer é a ação inversa, preservando o `id`. Ver 5.5
- **Rotas:** `/login` (pública, estática; tema claro fixo e a identidade da landing; "criar conta" leva à lista de espera até o cadastro existir), `/` (a **landing** pública,
  `components/landing/Landing.jsx`: tema claro fixo, Nunito, a mesma do app, CTA para a
  lista de espera no WhatsApp via `lib/contato.js`; o `proxy.js` manda quem já
  tem sessão para `/app`; o logo do login volta para ela) e `/app` (dinâmica: `layout` Server → `page` Server que busca → `AppRoot`
  client com `useHoje` + provider). Dentro de `/app` as 5 abas trocam por
  estado, não por navegação
- **Sessão: Auth.js v5**, e-mail e senha, JWT (obrigatório com Credentials),
  hash `bcryptjs`. A config é **partida em dois**: `auth.config.js` leve para o
  `proxy.js` (runtime edge, sem Prisma) e `auth.js` completo no Node. As regras
  de rota ficam no wrapper do `proxy.js`, não no callback `authorized`. Ver 5.6
- **`requireUser()`** escopa toda leitura e escrita, e redireciona para
  `/login` quando não há sessão. Não há cadastro: a conta é do dono, criada
  pelo seed
- **Serviço é catálogo, não texto** (5.7). `Entrada` e `Agendamento` apontam
  para `Servico`; a borda de leitura segue entregando `service` como nome, e por
  isso nenhuma lista mudou. Serviço se desativa, nunca se apaga — a relação é
  `Restrict`. `precoPadrao` é sugestão: o valor cobrado fica no lançamento
- **Produção tem dados reais** (branch `production` da Neon; o `.env.local`
  aponta para `development`). Ferramenta destrutiva de desenvolvimento —
  como "Restaurar dados de exemplo" — fica atrás de `NODE_ENV` **no cliente e
  na Server Action**: esconder o botão não basta, action é endpoint. Push na
  `main` faz deploy de produção; mudança vai por branch e preview

- **PWA (5.10):** o app se chama **Nico** (nome provisório; só aparece em
  `layout.jsx`, `Login`, `manifest.js` e `offline.html`).
  `src/app/manifest.js` + `public/sw.js`, registrado só em produção por
  `RegistrarServiceWorker`. O SW **nunca** cacheia HTML nem `/app` — só
  `/_next/static` e ícones. Os ícones saem de `scripts/gerar-icones.mjs`

## Armadilhas que já nos morderam

1. **MUI v9 removeu system props de `Stack`/`Box`.** `alignItems="center"` como
   prop solta vaza pro DOM e quebra o console — use `sx={{ alignItems: "center" }}`.
   `direction` e `spacing` seguem válidos.
2. **`Card` com `gap` precisa de `display: "flex"`** explícito.
3. **Comparadores de `sort` têm que ser ordem total.** Comparador não-transitivo
   ordena diferente no SSR e no cliente → erro de hidratação.
4. **Moeda sempre via `money()`/`BRL`**, nunca `toLocaleString` inline (locale
   divergente também quebra hidratação).
5. **`useWatch`, nunca `watch`** do React Hook Form — `watch()` desabilita a
   memoização do componente pelo React Compiler.
6. **As rampas tonais invertem no tema escuro.** `ramp[100]/ramp[800]` juntos
   funcionam nos dois temas; um lado da rampa com uma cor literal do outro
   lado, não — vira branco sobre branco no dark.
7. **`new Date("2026-08-01")` é UTC** e volta um dia no nosso fuso. Datas
   passam pelos helpers de `src/lib/periodo.js`, que remontam com
   `new Date(ano, mes, dia)`.
8. **A mesma armadilha ao contrário no banco:** Prisma devolve `@db.Date` como
   meia-noite **UTC**, então ali quem erra por um dia é o getter *local*. Use
   `isoDeDataUTC`, e só na borda de leitura.
9. **Mexeu no `schema.prisma`? Reinicie o `yarn dev`.** O client do Prisma é
   código gerado em `node_modules`, fora do alcance do hot reload: o processo
   segue com o client antigo em memória. O sintoma não aponta para a causa —
   `Cannot read properties of undefined (reading 'findMany')` numa tabela que
   existe. Em produção não acontece: lá cada deploy instala do zero e o
   `postinstall` gera o client antes do build.
10. **Erro de hidratação em atributo do `<html>` quase sempre é extensão do
   navegador**, não código. Antes de investigar, abra em aba anônima: se sumir,
   é extensão. O `<html>` já tem `suppressHydrationWarning` por isso — vale só
   para os atributos dele; divergência dentro das páginas continua acusada.
11. **`setState` depois de `await` sai da transição.** No React 19, dentro de
   `startTransition(async …)`, o que vem após o `await` comita na hora — e a
   Server Action responde antes do RSC do `revalidatePath` chegar. Por isso
   `executar` reabre a transição em volta do `aoConcluir`; sem isso o sheet
   fechava ~1,3 s antes de a lista ter o registro. Ver 5.5.
12. **Sem rede, Server Action rejeita; não devolve `{ erro }`.** `executar`
   captura e vira toast "Sem conexão". Chamar a action solta deixa a exceção
   escapar para o error boundary do Next — a tela "This page couldn't load" é
   **dele**, não do navegador. Ver 5.5.
13. **O CLI do Prisma ignora a `DATABASE_URL` que você passa.** O
   `prisma.config.ts` carrega o `.env.local` com `override: true`, então
   `DATABASE_URL=<produção> yarn prisma migrate status` consulta o
   `development` e responde "up to date" sobre o banco errado. Para olhar a
   produção, confira o host (`ep-long-field` é a `production`;
   `ep-purple-silence` é o `development`) ou consulte sem passar pela config.
   Na Vercel não acontece: lá não existe `.env.local`.

## Onde estamos

Etapas 0 a 5 **feitas** — o app está no ar na Vercel, usado todo dia com dados
reais. Detalhe em 6.1; o deploy e o fluxo de migração estão em 5.8 do
ARCHITECTURE. Depois delas entraram: o FAB da Início perguntando entrada ou
gasto (3.6), o catálogo de serviços (5.7) e Configurações — perfil e senha
pela tela (5.9).

**Mudou o schema?** `yarn db:migrate` local, branch de backup na Neon a partir
de `production`, conferir no preview, e só então juntar na `main` — o build
roda `prisma migrate deploy` sozinho.

`AUTH_SECRET` é obrigatório no `.env.local` — sem ele o login não assina nada.

### Onde cada coisa mora

| | |
|---|---|
| Código | `github.com/clodoaldojunior1/money-control`, branch `main` |
| Produção | Vercel; push na `main` publica |
| Banco | Neon, projeto **"Studio de Controle"** |
| Branches da Neon | `production` (real) · `development` (o do `.env.local` e dos previews) · `backup-AAAA-MM-DD` (criados antes de migração) |
| Variáveis | `DATABASE_URL` e `AUTH_SECRET`, um valor por ambiente na Vercel. `SEED_EMAIL`/`SEED_SENHA` só existem local |

Comandos de banco: `yarn db:migrate`, `db:seed`, `db:studio`. Segredos em
`.env.local` (fora do git); o template sem valores é o `.env.example`.

### Próximos passos

**Próximo: sistema fechado e pipeline de CI/CD** — plano em
[`.claude/PLANO-CICD.md`](.claude/PLANO-CICD.md), etapa por etapa: limpeza,
testes, migração fora do build com banco por PR, segurança, acabamento e a
pipeline. Até a etapa 7, push na `main` continua publicando sem checagem.

**Em andamento: deixar o app enxuto e com acabamento premium** — plano, decisões
e fases em [`.claude/PLANO-ENXUTO.md`](.claude/PLANO-ENXUTO.md). Fase 1 (podar o
que não funciona) feita; seguem estados vazios/erro/carregando, tema
persistido e o acerto de cada módulo. **O nome Nico é definitivo.** Desde
2026-12-10 o produto vai ser **aberto ao público e pago** (30 dias grátis, depois
R$ 29,90/mês; lista especial a R$ 19,90/mês). A landing já existe, com lista de
espera por WhatsApp; **cadastro, cobrança e recuperação de senha ainda não** —
e o design do login/cadastro é o próximo passo. Não reintroduza controles "Em
breve" nem cadastro antes dos testes de isolamento entre contas.

**A Agenda nova está no ar** — plano e andamento em
[`.claude/PLANO-AGENDA.md`](.claude/PLANO-AGENDA.md), arquitetura em 3.8.
Semana com linha do tempo, concluir e receber num passo
(`Entrada.agendamentoId`, migração aplicada na `production` pelo deploy de
2026-12-15, conferido no banco em 2026-12-28) e o FAB como único botão de
"novo" em todas as abas. Fora do plano,
candidatos em 6.4 do ARCHITECTURE:

- **Busca por texto** nas listas — não toca no banco e é o que ela sente no
  primeiro dia
- **Gerenciar serviços** (renomear, desativar) — o lugar já está reservado em
  Configurações — e o **gráfico de serviços**, que foi o motivo de estruturar
  o catálogo
- **Método de pagamento no gasto** — para conciliar com o extrato; exige
  migração

## Verificação

`yarn lint` + `yarn test` + validar no navegador em viewport mobile (5 abas, tema claro/escuro,
FAB → sheet → salvar/editar/excluir com desfazer) e conferir o console limpo.
Salvar, editar e excluir se conferem **no banco**, incluindo a data; o desfazer
de uma exclusão tem que devolver o mesmo id.

Mexeu em sessão? O roteiro é: credencial errada (mensagem, sem sessão), certa
(**chega** em `/app`), `/login` já logada (cai em `/app`) e Sair (`/app` volta
a barrar). Senha não se digita em campo por automação — para exercitar o
login, crie uma conta descartável com senha gerada na hora e apague depois.

Com o banco ligado, confira também **números** contra ele (`yarn db:studio`):
conversão errada na borda dá uma tela que parece certa com valores trocados.
O badge do Next dev tools fica em cima da aba "Início" — clique automatizado
ali acerta o badge, não o app. E o log do `next dev` lista cada Server Action
com argumentos: é ele que desempata quando a tela não diz qual ação rodou.

### Ao medir a UI pelo DOM

1. **`outerHTML`, `className` ou screenshot antes de `getComputedStyle`.** Esse
   último devolve valor defasado quando lido logo após um re-render — mostra o
   estado anterior. Já custou horas.
2. **Duas medições que se contradizem = sonda quebrada, não código quebrado.**
   Se o resultado é logicamente impossível (mesma variável, mesmo render,
   valores diferentes), o instrumento está errado. Desconfie dele primeiro.
3. **Valide a sonda num caso de resultado conhecido** antes de confiar nela.
4. **Reescreveu o mesmo arquivo duas vezes pelo mesmo sintoma sem resolver?**
   A hipótese está errada, não a implementação. Pare e reavalie — não tente a
   terceira variação.
5. Para pergunta visual ("de que cor está?", "está centralizado?"), o
   instrumento certo é o olho. Sem screenshot disponível, prefira ler o
   atributo `style`/`class` a inferir por estilo computado.
6. **Elemento certo, instância errada.** Procurar "o botão Desfazer" acha o do
   snackbar anterior, ainda não expirado, e desfaz a ação errada — parecendo
   ter dado tudo certo. Encadeando ações, espere o snackbar sumir ou
   identifique pelo texto da mensagem.
7. **Confira qual camada respondeu, não só que respondeu.** Por uma barra a
   menos no `matcher`, o proxy rodava só em `/` — e mesmo assim o teste de
   rota protegida passava, porque o `requireUser()` redirecionava por baixo.
   Um cabeçalho temporário na resposta do proxy distingue as duas.
