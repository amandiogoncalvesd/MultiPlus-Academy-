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

### 4. Contas, perfil e palavra-passe — **feito**

Regra institucional, decidida pela academia:

- **A administração não muda nem repõe a palavra-passe de ninguém.** Ao criar uma conta entrega a
  palavra-passe padrão do sistema (`src/config/account.ts`), e a conta fica marcada com
  `must_change_password` até o dono a trocar. Quem entra na padrão é levado a «A minha conta».
- **Só o dono edita o seu perfil**: nome, telefone, estado, descrição e fotografia. Nem a
  administração o faz por ele. Fica em `users` a identidade e em `profiles` a descrição.
- **Palavra-passe**: actual → nova → confirmação, com a actual verificada por reautenticação.
- **Suspender passa a ter efeito**: a entrada é recusada, a sessão guardada é encerrada, e uma
  política RLS restritiva (`account_active_guard`) corta o acesso de um token suspenso em todas as
  tabelas — sem reescrever política nenhuma.
- **Apagar conta** existe na interface, com confirmação a escrever o e-mail (não um «tem a certeza»).

Pendente:

- Aviso na interface quando a conta for suspensa com sessão aberta (hoje é no arranque seguinte).

Verificado no banco real (projecto `cufdcfzjhecvyjvzaisq`), não só em jsdom:

- Migrações 016, 017 e 018 aplicadas. A 017 acrescenta o guarda restritivo a **46 tabelas**.
- Com um token de aluno activo: `courses 0`, `users 1`. Posto a `SUSPENDED`: `courses 0`,
  `users 0`, `profiles 0`. A regra corta mesmo, não é decoração de interface.
- O mesmo aluno, só com o seu JWT, alterou `nome_completo` e `status_text` e escreveu a
  `biografia`; tentar pôr `role = 'ADMIN'` foi recusado pelo gatilho do projecto.
- A 018 fechou uma fuga real: `institution_settings` tinha `FOR SELECT USING (true) TO public`,
  portanto qualquer anónimo lia `contacto` e `dominio`. Antes: tabela 1 linha para `anon`;
  depois: tabela 0, vista `public_season_content` 1.
- `admin-users` publicado (versão 10) com `must_change_password: true` na criação.

Regra para o futuro: qualquer tabela nova com RLS leva o `account_active_guard` copiado, senão é
uma porta lateral por onde um token suspenso continua a entrar.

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
