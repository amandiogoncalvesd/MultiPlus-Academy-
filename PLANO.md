# Plano de reconstrução

Estado do redesenho da aplicação e ordem do que falta. Ordem deliberada: **primeiro a pele, depois
a lógica**. Um painel reorganizado sobre uma base visual inconsistente volta a ficar inconsistente
na semana seguinte.

## Regra de trabalho

**Antes de criar, procurar.** O projecto já tem os componentes partilhados que a maioria dos ecrãs
precisa. Um ecrã novo compõe-se com eles; não se reinventa uma tabela, um campo ou um modal.

| Já existe | Onde |
|---|---|
| Botões, campos, área de texto, badge, modal, `DefinitionItem` | `components/ui/Primitives.tsx` |
| Vazio / erro / esqueleto | `components/ui/States.tsx` |
| Pesquisa em pílula | `components/ui/SearchField.tsx` |
| Tema | `components/ui/ThemeToggle.tsx` |
| Avisos e confirmação | `components/ui/Toast.tsx`, `confirmDialog.tsx` |
| Estrutura de painel | `dashboard/DashboardShell.tsx` |
| Tabela, métricas, perfil, estado, distintivo | `dashboard/Dashboard*.tsx`, `StatusDot`, `NotificationBadge` |
| Conversas | `messaging/Chat*`, `MessageBubble`, `NewConversationModal` |

Se falta alguma coisa, o componente novo nasce em `components/ui/` e passa a ser o único.

## Fases

### 1. Fundação visual — **feito**

- Modo claro por omissão, memória da escolha, sem flash no arranque.
- Interruptor de tema único (`ThemeToggle`) no cabeçalho e no menu móvel.
- Cabeçalho: acções com caixa própria e hierarquia de três degraus; barra transparente só sobre
  a fotografia de Natal (antes ficava transparente com texto branco sobre papel).
- Escuro para a barra, o rodapé, a página inicial fora da época e as páginas públicas de conteúdo.
- Regras escritas em `DESIGN.md`.

### 2. Os três painéis — o mesmo esqueleto

- `DashboardShell` passa a ser o único andaime: barra lateral, topo, conteúdo, gaveta móvel.
- Aluno, professor e administrador perdem as três versões de barra lateral e de cartão.
- Tabelas → `DashboardTable`; números → `DashboardMetrics`; estados → `StatusDot`.
- Cada painel fica com uma página inicial, não com um mural.

### 3. Mensagens universal

Um ecrã, três permissões:

| Quem | Para quem |
|---|---|
| Administração | Qualquer pessoa do sistema, escolhida de uma lista |
| Professor | Professores, alunos, administração |
| Aluno | Alunos da sua turma |

A regra de quem fala com quem é uma só função, testada — não três ecrãs com regras parecidas.

### 4. Contas e palavra-passe — **em curso**

Feito:

- **Qualquer utilizador** muda a palavra-passe em `/conta` pelo método clássico (actual → nova →
  confirmação). A actual é verificada por reautenticação, que é a única prova honesta de que quem
  está ali é o dono da conta.
- A conta está acessível de todos os sítios: menu do cabeçalho e as três barras laterais.
- **Suspender conta passa a ter efeito.** Antes era só uma coluna: o Supabase continuava a aceitar
  as credenciais e qualquer sessão aberta ficava válida. Agora a entrada é recusada e a sessão
  guardada é encerrada no arranque.
- Criação de conta pela administração: gerar palavra-passe temporária, ver, e a indicação de que o
  utilizador a troca em «A minha conta».
- Removida a segunda implementação de criar/suspender/apagar utilizadores que vivia no
  `AdminPortal` e escrevia directo na tabela, sem auditoria. Ficou só a Edge Function.

Falta:

- A administração repor a palavra-passe de outra pessoa (Edge Function com chave de serviço).
- Suspensão ao nível da base: hoje quem já tem sessão aberta é travado pela aplicação; as
  políticas RLS ainda respondem a um token suspenso até ele expirar.
- Confirmação escrita (escrever o e-mail) antes de apagar, em vez de um simples «tem a certeza».

### 5. Construtor de aulas do professor

- Um só ecrã: lista de módulos à esquerda, editor à direita, pré-visualização ao lado.
- Guardar automático com estado visível ("a guardar…", "guardado há 2 min").
- Reordenar por teclado, não só por arrasto.
- Perguntas e respostas com o mesmo componente que o aluno vê.

### 6. Quiz

Um componente, três usos (criar, responder, rever). Tipos de pergunta num só sítio.

## Ordem

2 → 3 → 4 → 5 → 6. A 3 depende da 2 (o mesmo andaime) e a 4 é a que destranca o resto: sem
contas geridas pela administração, ninguém experimenta o sistema a sério.
