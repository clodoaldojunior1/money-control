# Plano: Agenda nova e o FAB como único "adicionar"

Desenho aprovado em 2026-12-14, no `design.pen` (saiu do repositório em
2026-12-28; recupera-se com `git show 858b508:design.pen > design.pen`):
`Agenda — Com atendimentos` e `Agenda — Concluir e receber`. A
`Agenda — Mobile` é a réplica do estado atual, para comparação.

Este plano detalha o item **Agenda** da Fase 3 do
[`PLANO-ENXUTO.md`](PLANO-ENXUTO.md) e acrescenta uma regra que vale para o app
inteiro (etapa 1).

## Andamento

| Etapa | Estado |
|---|---|
| 0 — design | ✅ `Agenda — Dia vazio`, `— Dia passado`, `— Sobreposição`, `— Escuro`, `Entradas/Materiais — Sem botão` |
| 1 — FAB único | ✅ |
| 2 — dia e semana | ✅ |
| 3 — linha do tempo | ✅ |
| 4 — concluir e receber | ✅ migração `20261214120000_concluir_e_receber` no `development` e na `production` (aplicada pelo deploy de 2026-12-15, sem o backup prévio; ver PLANO-CICD) |
| 5 — resumo do dia | ✅ |
| 6 — acabamento e docs | ✅ ARCHITECTURE 3.6, 3.8 e 5.4 |

Conferido no navegador (420 px, claro e escuro, console limpo) com uma conta
descartável: concluir e receber (entrada gravada com a data do atendimento e o
vínculo), desfazer (entrada some, status volta), excluir um recebido e desfazer
(mesmo id, entrada religada), Encaixar e FAB abrindo com dia e hora do contexto.

## Decisões

| | Decisão | Por quê |
|---|---|---|
| Adicionar | **O FAB é o único botão de "novo"** em todas as abas. Saem "Receber" (Entradas), "Material" (Materiais) e "Agendar" (Agenda) do título | O mesmo gesto no mesmo lugar em toda tela. Dois botões iguais na mesma tela fazem pensar que são ações diferentes |
| Estado vazio | Sem botão. Texto mais uma indicação do **+** ("Toque no + para registrar a primeira entrada") | Ensina o caminho que vai continuar servindo. Altera o item 1 da Fase 2 do PLANO-ENXUTO |
| Exceção | **"Encaixar cliente"** num horário livre da Agenda continua existindo | Não repete o FAB: abre o agendamento **já com dia e hora preenchidos**. É um atalho com contexto |
| Escopo da Agenda | **Dia selecionado** (`dia`, `"2026-12-14"`), independente do `periodo` | A agenda é do dia (5.x); o mês das finanças não deve mudar quando ela olha a semana que vem |
| Navegação | Faixa da semana (seg–dom) com setas; chip **"Hoje"** só aparece quando o dia selecionado não é hoje | Uma semana cabe em 480 px e responde "quando tenho vaga?" sem abrir dia por dia |
| Linha do tempo | Escala proporcional, **64 px por hora**. Janela padrão 08:00–18:00, ampliada para cobrir o primeiro e o último atendimento do dia | A duração e os buracos aparecem sem precisar ler os horários |
| Sobreposição | Atendimentos que se cruzam dividem a largura em colunas | Acontece (encaixe, duas clientes), e um bloco não pode esconder o outro |
| Hora atual | Linha do "agora" e o estado "a concluir" **só no cliente**, por um `useAgora()` que atualiza a cada minuto e é `null` no SSR | A mesma regra do `useHoje()`: o relógio do servidor divergiria na hidratação |
| Concluir | **"Concluir e receber"** abre um sheet com serviço e valor preenchidos e a forma de pagamento; grava a entrada e o status juntos. "Só concluir, sem registrar recebimento" fica como saída secundária | Acaba com o trabalho dobrado de concluir na Agenda e depois lançar a mesma coisa em Entradas |
| Vínculo | **Migração:** `Entrada.agendamentoId String? @unique`, `onDelete: SetNull` | Sem o vínculo, o "Recebido" do resumo seria um palpite (soma dos concluídos), nada impediria registrar duas vezes, e o desfazer não teria a entrada certa |
| Data da entrada | A **data do atendimento**, não a de hoje | Concluir na terça o atendimento de segunda põe o dinheiro no dia em que o serviço aconteceu |
| "Em atendimento" | Sai. A migração regrava esses registros como `Confirmado`; o seed e o `exemplo.js` deixam de gravar o valor | O formulário não oferece esse status e nada o define. Com a linha do "agora", ele virou redundante |

## Etapas

Cada etapa sai em uma branch própria, com preview conferido antes de ir para a
`main`. A 4 tem migração e segue o passo a passo de 5.8 do ARCHITECTURE.

### Etapa 0 — fechar o design (Pencil)

Desenhar no `design.pen` os estados que ainda faltam, antes do código:

- Dia vazio, com a faixa da semana e um único "Livre o dia todo · Encaixar cliente"
- Dia passado: nada de linha do "agora", e quem não foi concluído fica como "a concluir"
- Dois atendimentos sobrepostos
- Tema escuro da tela principal (lembrete: as rampas invertem, armadilha 6)
- Entradas e Materiais sem o botão do título, para conferir o equilíbrio do cabeçalho

### Etapa 1 — FAB como único "adicionar"  ·  sem schema

- Tirar o `Button` do título em `EntradasTab`, `MateriaisTab` e `AgendaTab`
  (e os imports que ficarem órfãos)
- O título vira um bloco só (título mais subtítulo), sem a `Stack` em linha
- Conferir que o `pb: 20` do conteúdo deixa o último card livre do FAB nas 5 abas
- ARCHITECTURE 3.6: registrar a regra ("o FAB é o único 'novo'; atalho só com
  contexto, como o Encaixar")

**Pronto quando:** nenhuma aba tem dois botões de adicionar, e o FAB abre o
sheet certo em cada uma (a Início continua perguntando).

### Etapa 2 — dia selecionado e faixa da semana  ·  sem schema

- Provider: estado `dia` (começa em `hoje`, como o `periodo`), `setDia`,
  `voltarParaHoje`, `ehHoje`. `agenda` passa a filtrar por `dia`
- `contagemPorDia`: um mapa `iso → quantidade`, que alimenta os pontinhos (de 1 a 4 pontos, 5 ou mais em cor de destaque)
- Helpers de semana em `src/lib/periodo.js` (segunda da semana, os 7 dias,
  deslocar uma semana), sempre por `new Date(ano, mes, dia)` (armadilha 7)
- Componente `ui/FaixaSemana.jsx`: dias como botões com `aria-pressed`, setas
  com `aria-label` ("Semana anterior")
- O FAB na Agenda abre o sheet com a **data do dia selecionado**, não a de hoje

**Pronto quando:** navegar para outra semana e voltar com "Hoje" funciona, e
criar um agendamento num dia futuro faz ele aparecer naquele dia.

### Etapa 3 — linha do tempo  ·  sem schema

- `src/lib/agenda.js` (funções puras, testáveis na Fase 4): `minutos("09:30")`,
  `duracaoEmMinutos("2h30")`, `fim()`, janela do dia, colunas para
  sobreposição e lacunas de 1 h ou mais (a menor duração em `DURATIONS`)
- `hooks/useAgora.js`: minuto atual, `null` até montar
- `AgendaTab` reescrita: régua das horas, blocos posicionados, linha do
  "agora" e horários livres com "Encaixar cliente"
- Estados do bloco, derivados e nunca gravados: **concluído** (esmaecido),
  **a concluir** (fim < agora e não concluído: borda, selo "Terminou às
  11:30" e botão), **próxima** (etiqueta "em 2h20"), **aguardando sinal**
  (âmbar), **confirmado** (azul)
- O bloco inteiro é um botão (`CardActionArea`, Fase 2 item 3) que abre a
  edição, com `aria-label` em frase completa ("Juliana Prado, 5D + Designer,
  09:30 às 11:30, R$ 100,00, confirmado")
- `openAgenda` aceita um rascunho (`{ date, hour }`) para o Encaixar
- Cores só por token: faixa e selo de cada status saem de `tagSx` e das rampas

**Pronto quando:** o dia de exemplo do design aparece igual na tela, sem
erro de hidratação, nos dois temas.

### Etapa 4 — concluir e receber  ·  **migração**

- Schema: `agendamentoId` em `Entrada` (opcional, único, `SetNull`).
  `UPDATE` de "Em atendimento" para "Confirmado" na mesma migração
- `concluirAgendamento(id, { servicoId, valor, metodo })` em
  `src/actions/agenda.js`, numa `prisma.$transaction`:
  1. lê o agendamento por `{ id, userId }`
  2. recusa se já houver uma entrada ligada (`{ erro }`)
  3. cria a entrada (cliente, serviço, valor, método, **data do atendimento**,
     `agendamentoId`)
  4. marca o agendamento como `Concluído`
  5. termina em `revalidatePath("/app")`
- Desfazer: `desfazerConclusao(id, statusAnterior)` apaga a entrada ligada e
  devolve o status anterior. O agendamento mantém o id
- Borda de leitura: o agendamento passa a trazer `recebido`
  (`{ valor, metodo, entradaId }` ou `null`)
- `ConcluirSheet.jsx` com React Hook Form: serviço (trocável), valor
  (`FormMoneyField`, sugerindo o do agendamento) e forma de pagamento
  (`FormSegmented` com `METHODS`)
- `AgendaSheet` de um agendamento que já foi recebido: mostra "Recebido
  R$ 100,00 via Pix" e não oferece mudar o status (para desfazer, exclui-se
  a entrada)
- `dominio.js`: sai "Em atendimento" de `STATUS_TAG`; sai do seed e do `exemplo.js`

**Pronto quando:** concluir, conferir no banco (entrada com a data do
atendimento e o vínculo, status Concluído), desfazer (entrada some, status
volta, mesmo id) e tentar concluir duas vezes (recusado).

### Etapa 5 — resumo do dia  ·  sem schema

- Card: **Recebido** (soma de `recebido.valor`) em destaque, **Previsto**
  (soma dos valores do dia) ao lado e a barra de progresso entre os dois
- Linha de apoio: "4 atendimentos · 7h ocupadas · 1 a concluir" (o "a
  concluir" só aparece com `useAgora` montado)
- O rótulo diz o dia: "Recebido · hoje, 14 dez" ou "Recebido · ter, 15 dez"
- Plural certo: "1 atendimento", "2 atendimentos"

**Pronto quando:** os números do card batem com o `db:studio` num dia com
recebimento de valor diferente do previsto.

### Etapa 6 — acabamento e documentação

- Estado vazio do dia (Etapa 0), seguindo a regra da etapa 1
- Passada nos dois temas e no console
- Atualizar o ARCHITECTURE (3.6, a Agenda por dia, `concluirAgendamento` em 5.4,
  o schema), o PLANO-ENXUTO (Agenda feita) e a seção "Onde estamos" do CLAUDE.md

## Verificação (em toda etapa)

`yarn lint`, mais o roteiro do CLAUDE.md em viewport mobile: as 5 abas,
tema claro e escuro, FAB → sheet → salvar/editar/excluir com desfazer,
console limpo. Salvar e excluir se conferem **no banco**, incluindo a data.

## Fora deste plano

- Lembrete para a cliente por WhatsApp e cobrança do sinal: pedem dado novo
  (telefone) e são outro produto
- Visão de mês na Agenda: a faixa da semana com os pontinhos cobre o "tenho
  vaga?" do dia a dia
- Arrastar um bloco para remarcar: no celular briga com a rolagem; editar no
  sheet resolve
