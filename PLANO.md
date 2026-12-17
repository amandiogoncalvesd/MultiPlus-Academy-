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

### 4. Contas e palavra-passe

- **Qualquer utilizador** muda a sua palavra-passe pelo método clássico: actual, nova, confirmação.
- **Administração** cria contas com palavra-passe, activa, desactiva e apaga utilizadores.
- Desactivar é retirar acesso, não apagar: o histórico de notas e mensagens fica.
- Apagar pede confirmação escrita e fica registado.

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
