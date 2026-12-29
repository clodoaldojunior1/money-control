# Plano: app enxuto, com acabamento premium

Os cinco módulos ficam (Início, Entradas, Gastos, Materiais, Agenda). O que muda:
sai tudo que não funciona, e tudo que fica passa a ter um estado para cada
situação.

**Enxuto** = nenhum controle que não faz nada.
**Premium** = todo estado tem tela (vazio, carregando, erro) e os números dizem
o mesmo que os rótulos.

## Decisões (Fase 0)

| | Decisão |
|---|---|
| Nome | **Nico é definitivo.** "Lash Studio" sobrevive só em nomes de pasta e comentários — limpar quando passar por lá |
| `/` e `/cadastro` | Apagados no enxugamento; **revertido em 2026-12-10**: `/` voltou como landing pública (o app vai ser aberto e pago). `/cadastro` segue por fazer |
| Agenda | **Decidido em 2026-12-14**: semana com linha do tempo, concluir e receber num passo, FAB como único "adicionar" no app — ver [`PLANO-AGENDA.md`](PLANO-AGENDA.md) |

## Critérios de pronto

| Critério | Estado |
|---|---|
| Nenhum controle que não faz nada | **feito na Fase 1** |
| Toda lista tem estado vazio | Fase 2 |
| Toda tela tem carregando, erro e 404 do app | Fase 2 |
| Teclado e leitor de tela alcançam tudo (cards viram botões) | Fase 2 |
| Tema lembrado entre aberturas | Fase 2 |
| Números e rótulos dizem a mesma coisa | Fase 3 |

## Fase 1 — podar  ✅

Sem schema, sem actions, sem banco.

- Login: saíram "Esqueci a senha", "Continuar com Google", "Manter conectada",
  "Cadastre-se" e o cabeçalho que voltava à landing
- Cabeçalho do app: saiu o sino de Notificações (sem `onClick`)
- Drawer: saíram Clientes e Relatórios ("Em breve"), o "Plano Pro" fixo, as 5
  abas que já estão na barra de baixo e o alternador de tema (está no
  cabeçalho). Ficam Configurações, Restaurar (só dev) e Sair
- Configurações: saiu o card "Serviços — Em breve". O item continua em 6.4
- Landing, Register, AuthHeader, `/cadastro`, `FormCheckbox`, tokens
  `deepSurface`/`onDeepSurface` e os 5 SVGs de exemplo do Next

**Sem recuperação de senha.** Quem esquece precisa de reset manual no banco, e
não existe procedimento seguro escrito. O `db:seed` **não serve**: ele regrava
dados. Fica como lacuna conhecida.

## Fase 2 — fundação premium

1. **Estados vazios** — um componente (`EstadoVazio`) nas 5 abas, **sem botão**:
   apontam para o + ("Toque no + para registrar a primeira entrada"). O FAB é o
   único "adicionar" (ver PLANO-AGENDA)
2. **`loading.jsx`, `error.jsx`, `not-found.jsx`** em `src/app/app/`
3. **Cards clicáveis viram botões** (`CardActionArea`) nas 4 listas
4. **Persistir o tema**: cookie lido no servidor, para o `<html>` sair certo sem
   piscar; respeitar `prefers-color-scheme` na primeira visita (desenho em 6.4)
5. **Medir a latência de salvar**: a região da função na Vercel é a mesma do
   banco na Neon? Não foi medido

## Fase 3 — por módulo

**Início**
- "Ver tudo" leva a Gastos, mas a lista mistura entradas e gastos
- "lucro/prejuízo" é faturamento − gastos de **trabalho** (sem os pessoais):
  dizer isso no rótulo

**Entradas** — agrupar por dia com subtotal; resumo por forma de pagamento

**Gastos**
- A barra Trabalho/Pessoal mostra **metade/metade com os dois zerados**
  (`Math.max(x, 1)`)
- Agrupar por dia

**Materiais**
- **A lista ignora o período e o total do topo respeita**: em "agosto" aparecem
  compras de julho ao lado de um total de agosto. Separar "Estoque" (tudo) de
  "Compras do mês" (período)
- **Baixa rápida** (−1 no card, com desfazer): é o uso do dia a dia
- Estoque baixo primeiro

**Agenda** ✅ (no ar desde 2026-12-15) — plano próprio em [`PLANO-AGENDA.md`](PLANO-AGENDA.md): faixa da
semana, linha do tempo, concluir e receber (com migração) e o fim do
`"Em atendimento"`

**Configurações** — gerenciar serviços (renomear, desativar)

## Fase 4 — testes (pela skill de testes)

Itens 1 a 3 feitos em 2026-12-29, na etapa 2 do [`PLANO-CICD.md`](PLANO-CICD.md).

1. `periodo.js`: virada de mês e de ano, UTC, `deslocarPeriodo`
2. `leitura.js`: Decimal → Number, `@db.Date` → ISO, derivados
3. Isolamento entre contas: A não altera nem exclui registro de B, em cada action
4. Fluxos pelo navegador (salvar, editar, excluir, desfazer com o mesmo id) —
   **depois** da Fase 3, para não testar tela que ainda vai mudar

## Fora de propósito

Busca por texto, gráfico de serviços, offline real, Clientes, Relatórios,
Google login, e-mail transacional. Têm valor, mas nenhum é necessário para o app
estar fechado.

## Cuidados

- Nada deste plano exige migração. Se um dia entrar método de pagamento no
  gasto, vale o fluxo de 5.8 (backup, preview, merge)
- Uma branch por fase, preview na Vercel, merge só depois de conferir
- Cada fase termina com o que o CLAUDE.md pede: `yarn lint`, 5 abas em viewport
  mobile, tema claro e escuro, console limpo
