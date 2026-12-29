# Plano: sistema fechado e pipeline de CI/CD

Varredura feita em 2026-12-16, depois do deploy da Agenda nova. O gatilho foi
o deploy de produção de 2026-12-15, que falhou duas vezes por motivos que uma
pipeline pegaria:

- **A fonte veio da rede no meio do build**: o `next/font/google` não conseguiu
  baixar a Nunito e o build caiu
- **O banco ficou à frente do código**: o `prisma migrate deploy` roda dentro do
  `build` e aplicou a migração antes de o build falhar. Desta vez não fez mal
  (a coluna era opcional); uma migração que apague coluna derrubaria o app no ar
- **O backup da `production` na Neon foi pulado**, porque dependia de alguém
  lembrar e de a CLI estar logada

Hoje qualquer push na `main` publica em produção sem nenhuma checagem, e o
projeto não tem nenhum teste.

## Andamento

| Etapa | Estado |
|---|---|
| 1 — limpeza | ✅ 2026-12-28 |
| 2 — testes | ✅ 2026-12-29 |
| 3 — migração fora do build e banco por PR | ⬜ |
| 4 — segurança | ⬜ |
| 5 — acabamento do produto | ⬜ |
| 6 — pipeline | ⬜ |
| 7 — proteção da `main` | ⬜ |

## Decisões

| | Decisão | Por quê |
|---|---|---|
| CI | **GitHub Actions** para checar; **Vercel** continua publicando | A Vercel já faz preview e produção bem. Falta só o portão antes |
| Testes | **Vitest** | Roda ESM puro sem configuração, e `lib/` e `server/` já são módulos puros |
| Migração | **Sai do `build`.** Vira o script `db:deploy`, que roda antes do build só onde deve | Um build que falha não pode ter mexido no banco. Um build de verificação de PR não pode tocar banco nenhum |
| Compatibilidade | **Toda migração funciona com o código do deploy anterior.** Remover ou renomear coluna leva dois deploys: o código para de usar, depois a coluna sai | Entre a migração e o deploy novo, o código antigo segue no ar, e ontem ficou assim por horas |
| Banco por PR | **Uma branch da Neon por PR**, criada a partir do `development` e apagada no merge | Com todos os previews no mesmo `development`, a migração de uma branch afeta as outras e os testes de isolamento pisam uns nos outros |
| Backup | **Automático** no merge: branch `backup-AAAA-MM-DD` da `production` antes da migração | O passo que dependia de memória foi justamente o que faltou |
| Node | **Fixado em 24** em `engines` e `.nvmrc`, igual ao do painel da Vercel. Localmente o fnm troca pelo `.nvmrc` | Rodava Node 26 local, o README dizia "20+" e a Vercel usa 24 |

## Etapas

Cada etapa sai em uma branch própria, com preview conferido antes da `main`.
Até a etapa 7, o merge continua manual, então a verificação do CLAUDE.md
segue valendo em cada uma.

### Etapa 1 — limpeza  ·  sem risco

- `eslint.config.mjs`: `.claude/**` no `globalIgnores`, para o `yarn lint`
  normal bastar e o CLAUDE.md deixar de pedir `yarn eslint src`
- Node fixo: `"engines": { "node": "<versão do painel>" }` no `package.json` e
  `.nvmrc`. Conferir antes qual versão a Vercel está usando
- Nunito local: os arquivos `.woff2` no repositório, `next/font/local` no
  `src/app/layout.jsx`. Mesmos pesos de hoje, o visual não pode mudar
- Dependências sem uso em `src`: `axios`, `gsap`, `lenis`, `framer-motion`,
  `material-react-table`, `tailwindcss`, `@tailwindcss/postcss` e o
  `postcss.config.mjs`, que não serve a nenhum CSS
- Arquivos versionados por engano: `generated.png`, `.neon`, `.agents/`,
  `skills-lock.json`, `.claude/launch.json`. O `design.pen` acabou saindo
  também, por decisão do dono (commit `delete pen`); recupera-se de `858b508`
- README: nome Nico, produto aberto ao público, Node fixo, como rodar os testes
  (depois da etapa 2)
- Docs: as três frases que ainda dizem que a migração `concluir_e_receber` não
  está na `production` (CLAUDE.md, PLANO-AGENDA, PLANO-ENXUTO)

**Pronto quando:** `yarn install && yarn lint && yarn build` passa do zero,
num clone limpo, sem acesso a `fonts.googleapis.com`, e as 5 abas aparecem
iguais nos dois temas.

**Feito em 2026-12-28:**

- `yarn install --frozen-lockfile`, `yarn lint` e `next build` passam no
  Node 24, e o build não tem nenhuma referência ao Google Fonts
- A Nunito saiu do Google Fonts como o mesmo arquivo que ele serve (variável,
  400 a 800, subconjunto latin), com a licença OFL ao lado. A landing e o login
  saíram idênticos ao build anterior na captura de tela. As abas usam a mesma
  fonte pela mesma variável `--font-app`
- Os arquivos de agente e da CLI da Neon saíram do git mas ficam na máquina,
  agora no `.gitignore`
- Achado no caminho: o `prisma.config.ts` sobrescreve a `DATABASE_URL` com o
  `.env.local` (armadilha 13 do CLAUDE.md). Vale tratar na etapa 3, quando a
  migração ganhar passo próprio
- Achado no clone limpo: o `next build` exige `DATABASE_URL` e
  `AUTH_SECRET` definidas, mesmo sem conectar (o client do Prisma valida ao
  ser importado). Com valores falsos ele passa. A etapa 6 roda o build assim

### Etapa 2 — testes  ·  sem schema

Esta etapa é a Fase 4 do [`PLANO-ENXUTO.md`](PLANO-ENXUTO.md), menos os fluxos
pelo navegador.

- Vitest e o script `test`
- **Puros**: `lib/periodo.js` (virada de mês e de ano, `deslocarPeriodo`,
  semana que cruza o mês) e `lib/agenda.js` (janela do dia, colunas de
  sobreposição, horários livres, `estadoDoBloco` em cada relação com hoje)
- **Borda de leitura**: `server/leitura.js`, Decimal → Number, `@db.Date` →
  ISO sem voltar um dia (armadilhas 7 e 8), o `recebido` do agendamento
- **Borda de escrita**: `server/escrita.js` recusa valor zero, negativo e
  texto vazio
- **Isolamento entre contas** (precisa de banco, por isso só roda de verdade
  na etapa 3): duas contas descartáveis; A tenta atualizar, excluir, concluir e
  desfazer registros de B, em cada action. Tudo tem que voltar "não
  encontrado" sem tocar no registro. É pré-requisito do cadastro público

**Pronto quando:** `yarn test` passa local, e um teste quebrado de propósito
(trocar `isoDeDataUTC` pelo getter local) fica vermelho.

**Feito em 2026-12-29:**

- Vitest 5, `yarn test`, 86 testes em 5 arquivos ao lado do código
  (`src/**/*.test.js`). O fuso fica fixo em `America/Sao_Paulo` no
  `vitest.config.mjs`: em UTC, o getter local e o UTC dão o mesmo dia e o
  teste das armadilhas 7 e 8 não provaria nada
- Trocar `isoDeDataUTC` pelo getter local deixa 5 testes vermelhos
- O isolamento (`src/actions/isolamento.test.js`) roda com
  `TEST_DATABASE_URL` e fica pulado sem ela. Já rodou de verdade, num branch
  temporário da Neon criado a partir do `development` e apagado em seguida:
  18 de 18. Cada sonda foi validada: tirar o `userId` de um `where` ou
  desfazer uma das correções abaixo deixa o teste correspondente vermelho
- O isolamento achou dois furos, corrigidos:
  - `desfazerConclusao` com o id de outra conta não mexia em nada, mas
    respondia sucesso. Agora responde "Agendamento não encontrado."
  - `substituirDados` aceitava um `servicoId` de outra conta, e a leitura
    passava a mostrar o nome do serviço dela. A trava de `NODE_ENV` deixa a
    ação só no `yarn dev` (preview e produção são `production`), então nunca
    esteve exposta; mas a doc dizia que nenhum id de outra conta era
    alcançável dali. Agora todo lançamento tem que apontar para um serviço do
    próprio retrato
- Para a etapa 3: o CI precisa do mesmo branch descartável por execução, e da
  `TEST_DATABASE_URL` dele

### Etapa 3 — migração fora do build e banco por PR

- `package.json`: `build` vira só `next build`; `db:deploy` =
  `prisma migrate deploy`
- Vercel: Build Command = `yarn db:deploy && yarn build`, para produção e
  preview seguirem como hoje até a pipeline existir
- Integração Neon ↔ Vercel (ou Neon ↔ GitHub Actions): uma branch de banco
  por PR, com a `DATABASE_URL` dela no preview
- ARCHITECTURE 5.8: a regra de compatibilidade das migrações e o novo fluxo

**Pronto quando:** um PR de teste com uma migração boba ganha banco próprio, o
preview roda nele, o `development` não muda, e a branch some no merge.

### Etapa 4 — segurança

- **Limite de tentativas no login**: depois de N erros por e-mail (e por IP),
  esperar antes de tentar de novo. Uma tabela no Postgres basta, sem serviço
  novo. **Tem migração**: segue a etapa 3
- **Cabeçalhos**: `next.config.mjs` com CSP, `frame-ancestors 'none'`,
  `Referrer-Policy`, `Permissions-Policy` e `X-Content-Type-Options`. Conferir
  que o service worker e o MUI (estilos inline do Emotion) continuam funcionando
- **Contas**: 2FA na Vercel (a CLI pediu), na Neon e no GitHub
- **Dependências**: Dependabot (ou `yarn npm audit` no CI) e atualizar o Prisma,
  que o build já avisa estar atrasado. Atualizar fora de uma migração

**Pronto quando:** a 6ª senha errada seguida é recusada mesmo se estiver
certa, o `curl -I` de produção mostra os cabeçalhos, e o roteiro de sessão do
CLAUDE.md passa.

### Etapa 5 — acabamento do produto

O que vale fechar antes de a pipeline passar a testar as telas:

- `loading.jsx`, `error.jsx` e `not-found.jsx` em `src/app/app/` (Fase 2 do
  PLANO-ENXUTO)
- A barra Trabalho/Pessoal em Gastos: metade/metade com os dois zerados
  (`Math.max(x, 1)` em `GastosTab.jsx`)
- Agenda: concluído sem recebimento ganha "Registrar recebimento", serviço e
  valor travados num atendimento já recebido, e o `P2002` do duplo toque vira
  "Este atendimento já foi recebido"

**Pronto quando:** derrubar o banco no preview mostra o `error.jsx` do app, e
não a tela do Next.

### Etapa 6 — a pipeline

```
PR aberto / push na branch
  └─ GitHub Actions
       ├─ install (yarn, cache, Node do .nvmrc)
       ├─ lint
       ├─ test (puros e bordas)
       ├─ banco do PR: migrate deploy → testes de isolamento
       └─ next build (sem banco)
  └─ Vercel preview (banco = branch do PR)

Merge na main
  ├─ backup: branch backup-AAAA-MM-DD da production
  ├─ migrate deploy na production
  ├─ Vercel production
  └─ smoke test: / e /login 200, /app → /login
```

- Segredos só nos Secrets do GitHub e nas variáveis da Vercel. Uma chave de
  API da Neon com o menor escopo possível. Nada no log: conferir que nenhum
  passo imprime a `DATABASE_URL`
- O smoke test falhando avisa, não desfaz sozinho: o rollback é o "Promote"
  do deploy anterior na Vercel, e fica escrito no 5.8

**Pronto quando:** um PR com lint quebrado, outro com teste quebrado e outro
com build quebrado ficam vermelhos, e um PR limpo vai até produção com o
backup criado.

### Etapa 7 — proteção da `main`

- GitHub: push direto proibido, merge só por PR com os checks da etapa 6 verdes
- CLAUDE.md: "push na `main` publica" vira "merge de PR verde publica"

**Pronto quando:** `git push origin HEAD:main` é recusado.

## Fora deste plano

- Testes de navegador automatizados (Playwright) no CI: entram depois da Fase 3
  do PLANO-ENXUTO, para não testar telas que ainda vão mudar
- Ambiente de staging separado: preview com banco próprio por PR cobre isso
- Monitoramento de erros (Sentry ou parecido): vale quando houver clientes
  pagando
