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

- **feito** — `DashboardShell` é o único andaime: barra lateral, topo, conteúdo, gaveta móvel.
  Saíram `AdminShell`, `StudentShell`, `InstructorShell` e o `DashboardShell` da demonstração;
  as três barras laterais (240, 245 e 248 px) e as três topbars são uma.
- **feito** — números → `DashboardMetrics`, usado no início dos três painéis. O bloco que veio da
  demonstração dizia «+ Estável» para uma subida e não deixava o número abrir a página que o explica.
- **feito** — estados → `StatusDot` no ponto de presença das mensagens (com texto, não só cor).
- **feito** — tabelas → `DashboardTable`, nas três páginas que tinham uma à mão (alunos do curso,
  utilizadores, candidaturas). A tabela aceita a barra de filtros da página, a versão em cartões
  para ecrã estreito e um estado vazio que diz o que fazer. A linha deixou de ser clicável: a de
  candidaturas abria a ficha com `onClick` na linha, um atalho de rato sem equivalente de teclado.
- **feito** — cada painel abre numa página: início com indicadores, próxima acção e o que exige
  atenção; não um mural de tudo.

### 3. Mensagens universal — **feito**

Um ecrã, três permissões:

| Quem | Para quem |
|---|---|
| Administração | Qualquer pessoa do sistema, escolhida de uma lista |
| Professor | Professores, alunos dos seus cursos, administração |
| Aluno | Colegas e professores dos cursos em que está matriculado, administração |

A regra de quem fala com quem é uma só função, testada — não três ecrãs com regras
parecidas: `src/lib/messaging/permissions.ts` (`canMessage`, com a tabela escrita ao
lado e 14 testes) e `src/lib/messaging/audience.ts`, que resolve «a minha turma» a
partir de matrículas e de quem lecciona o quê.

O aluno chega à administração de propósito: há pedidos (matrícula, documento,
pagamento) que só a secretaria resolve. O que a regra impede é o que ninguém deve
poder fazer — um aluno escrever a outro com quem não partilha turma, ou um professor
a um aluno que não é seu.

O ecrã é um só para os três: `MessagesWorkspace` monta o mesmo `ChatShell` no
separador de mensagens de cada painel, com `contentMode="fill"`. A página autónoma
`MessagesPage` saiu; o sino, a navegação inferior e os avisos abrem o separador.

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
- **«A minha conta» vive dentro do painel.** Era uma página do site: quem entrava com a palavra-passe
  padrão — e a entrada manda essa conta para lá — via os seus dados com o cabeçalho público, o botão
  «Candidatar-me» e o rodapé de marketing à volta, ou seja, uma página privada com moldura de montra.
  Passa a ser o separador `conta` do painel do papel (`lib/account/portalFor.ts`, 4 testes), aberto
  pelo menu do canto, pela barra lateral e pelo endereço `/conta`. O antigo separador `profile` do
  aluno escrevia nos mesmos sítios e saiu; sobrou um sítio para editar identidade e palavra-passe.

- **Suspender com a sessão aberta tem aviso imediato.** O token de uma conta suspensa continua
  válido para o Supabase; o guarda da base é que passa a devolver zero linhas. Enquanto há sessão,
  a app sonda o próprio estado uma vez por minuto e sempre que a janela volta ao primeiro plano;
  se a linha desaparecer (ou o estado deixar de ser `ACTIVE`), fecha a sessão e diz porquê com a
  frase da entrada, em vez de deixar um ecrã vazio. A leitura da sonda é uma função pura —
  `lib/account/sessionWatch.ts`, 5 testes — e um erro de rede devolve «não sei», para não fechar
  uma sessão boa por causa de um soluço.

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

### 4.1 Limpeza do portal de administração — **feito**

Auditoria ao frontend de admin. O que estava errado e como ficou:

- **Uma falha de leitura aparecia como academia vazia.** As onze consultas
  descartavam `error`, por isso um RLS fechado mostrava `0 utilizadores`. Agora
  cada resposta passa por `must()`, que lança, e o separador inteiro mostra o
  erro com botão de repetir. A falha deixou de ser indistinguível de perda de dados.
- **Onze consultas em série a cada clique num separador** passaram a uma vaga em
  paralelo ao entrar, e nova leitura só depois de uma alteração.
- **59% do `AdminPortal` era cadáver**: 58 de 98 `useState` sem uso, 129
  declarações não usadas, uma aba `mensagens` que o tipo não admitia, um modo de
  alto contraste que nenhum botão ligava, uma geradora de palavras-passe que
  contradizia a política. O ficheiro caiu de 641 para 409 linhas — e as que
  restam são todas alcançáveis.
- **Preço, horário, carga horária e nota eram inventados** no mapeamento
  (`'450.000 Kz'`, `'Terças e Quintas, 18h30'`, `'92/100'`) porque as linhas
  eram forçadas a caber no tipo `Course`. Nasceram `AdminCourse` e
  `AdminCertificate`, que dizem apenas o que a base tem, e o preço passou a ser
  o `numeric` real.
- **O certificado impresso do aluno** deixou de imprimir nota, número e docente
  inventados quando não os tinha: imprime só o que está registado.
- **Uma conta, um sítio**: `AdminProfilePage` foi apagado. A sidebar e o menu do
  topo levam a «A minha conta», como todos os papéis.
- **Rótulos honestos**: «Alunos com acesso» conta só quem entra; `INACTIVE`
  passou a ter nome próprio em vez de aparecer como suspenso; as turmas contam
  matrículas activas e dizem-no.
- **`must_change_password` ficou visível**: o diretório mostra quem ainda usa a
  palavra-passe padrão, e a fila de atenção avisa.
- **Pesquisa da topbar removida**: dizia «pessoas ou cursos» e só filtrava
  pessoas, duplicando a caixa que a página de utilizadores já tem.
- **Criar um administrador pede confirmação** — era um `<select>` sem atrito.
- **Uma escada escura em vez de quatro azuis**: `surface-raised` e `border-dark`
  como tokens, e todos os hexadecimais avulsos substituídos.
- **Português de Portugal** em todo o painel: 13 marcas de pt-BR corrigidas.
- **Movimento reduzido**: a transição entre separadores passa a respeitar
  `prefers-reduced-motion` (a regra CSS não alcançava o JavaScript).
- **Ficheiros legíveis**: os cinco componentes escritos numa única linha foram
  reformatados e passaram por `prettier` no perfil do repositório.
- **Testes**: `src/lib/admin/overview.ts` guarda o cálculo dos números e da fila
  de atenção, com sete testes. Não havia um único teste na administração.

**Nota que ficou a dívida, agora fechada.** O portal do professor tinha os três
sintomas do portal da administração — `highContrast` inalcançável, um separador `perfil`
paralelo à «A minha conta» e uma pesquisa de topbar que só filtrava uma página. Varridos:
`highContrast` não existe em `src/`, não há separador `perfil` (o perfil vive em «A minha
conta») e a única pesquisa é a dos materiais, dentro do próprio separador. A nota antiga
saiu do plano em vez de ficar a pedir trabalho que já não existe.

### 5. Construtor de aulas do professor — **feito**

- **feito** — um só ecrã: lista de aulas à esquerda (com resumo, reordenar e remover), editor no
  meio, cartão do aluno à direita — as três colunas ao mesmo tempo, sem sub-ecrãs. Neste separador
  o diálogo ocupa o ecrã inteiro e cada coluna rola por si. O aviso «descartar edição?» ao mudar de
  separador desapareceu (o texto guarda-se sozinho e o resto do estado fica em memória), e depois
  de guardar a aula continua aberta, já com a ordem e o estado que vieram do servidor.
  Contas e etiquetas em `lib/lessons/builder.ts` (resumo, janela de acesso, domínio do vídeo,
  perguntas prontas a mostrar) — 16 testes.
- **feito** — guardar automático com estado visível: «A guardar…», «Guardado há 2 min»,
  «Não foi possível guardar (agora mesmo). Tente outra vez». Grava o texto da aula; estado,
  janela de acesso e questionário ficam no «Guardar aula» porque têm regras que travam.
  `lib/lessons/autosave.ts`, `hooks/useAutosave.ts`, `components/lessons/AutosaveHint.tsx`.
- **feito** — reordenar por teclado: botões subir/descer por aula, com rótulo que diz de quem se
  trata e desactivados nos extremos. A coluna `ordem` passou a ser escrita (`lessonService.reorderLessons`),
  em vez de a lista numerar pelo índice da resposta.
- **feito** — perguntas e respostas com o mesmo componente que o aluno vê: `QuizQuestionCard`
  em `answer` (aluno), `review` (correcção) e `preview` (construtor). Antes o professor publicava
  uma maquete de caixas de texto.

### 6. Quiz — **feito**

Um componente, três usos (`QuizQuestionCard`); tipos e contas num só sítio
(`lib/quiz/quiz.ts`: `asQuiz`, `questionProblems`, `invalidQuestions`, `scoreQuiz`). Antes de
publicar, o construtor diz qual é a pergunta que falta completar.

### 7. Criar contas pela administração — **feito**

A administração não conseguia criar contas: o ecrã devolvia «Edge Function returned a
non-2xx status code» e nada ficava criado. A função estava publicada (versão 10), mas o
worker **não arrancava**: o gateway respondia `503 BOOT_ERROR` a qualquer pedido — até ao
`OPTIONS` que o browser manda antes do `POST`. A causa estava no arranque a resolver
módulos remotos: `deno.land/std@0.168.0/http/server.ts` e `esm.sh/@supabase/supabase-js@2`.

- **feito** — `supabase/functions/admin-users/index.ts` reescrito sem um único import:
  `Deno.serve` e `fetch` contra `/auth/v1` e `/rest/v1`. Responde em português, distingue
  401/403/404/422, apaga a conta a meio se o perfil não ficar completo (nunca meias
  contas) e recusa suspender ou apagar a própria conta.
- **feito** — o erro real chega ao ecrã: `lib/supabase/invoke.ts` lê o `{ error }` que a
  função escreve, coisa que o `functions.invoke` deitava fora. Aplicado nas oito chamadas
  a edge functions da aplicação; antes todas diziam «non-2xx» e escondiam a razão.
- **verificado em produção** — `OPTIONS` responde 200; criar aluno devolve 200 com papel,
  telefone, `must_change_password = true` e perfil criado; suspender e apagar devolvem 200;
  apagar a própria conta devolve 403. As contas de teste foram apagadas e o projecto ficou
  com os mesmos 5 utilizadores de antes.
- **seguimento** — `get-applications` vivia só na cloud e estava partida: nenhum ecrã a chamava
  (a aplicação lê `applications` por PostgREST, com RLS) e, a quem a chamasse, respondia 502 pela
  coluna `courses.titulo`, que se chama `title`. Pior: não verificava o papel — bastava um JWT de
  aluno para listar nome, email e telefone de todos os candidatos, porque a consulta usa a chave
  de serviço. Passou a estar no repositório, sem imports, com verificação de ADMIN, CORS e a
  coluna certa. Publicada como v6 e verificada: aluno → 403, administrador → 200.

### 8. Avisos do site e o resto das funções — **feito**

Depois do 503 da `admin-users` varri os seis endpoints e a RLS das tabelas que lhes tocam.

- **`notify-application` era inalcançável.** Tinha `verify_jwt: true` e nenhum CORS, mas os
  formulários de contacto e de candidatura estão na parte aberta do site: o gateway respondia
  401 antes de a função correr, o `catch` do cliente engolia o erro e a secretaria nunca recebia
  aviso — só o atalho «enviar por e-mail». Passa a ser pública (sem JWT), com CORS, honeypot,
  limites de tamanho e um limite por IP em memória. Publicada como v6 e verificada: `OPTIONS`
  devolve 200, um pedido anónimo chega à função (422 com corpo vazio), o honeypot responde «ok»
  sem enviar, e um contacto real voltou com `email_id` da Resend.
  Nota de conta, não de código: o remetente `onboarding@resend.dev` é o sandbox da Resend e
  só entrega ao e-mail dono da conta — para enviar a candidatos é preciso verificar um domínio.
- **`admin-settings` migrada** para `Deno.serve` + `fetch` e com um defeito corrigido: `dominio`
  é NOT NULL e o formulário não o obriga, por isso gravar com o campo vazio dava 500. Agora vazio
  significa «manter». v7, verificada com um administrador a sério (200, domínio intacto).
- **`certificate-files` e `student-files`** revistas: os porteiros estão certos (dono, admin ou
  professor do curso; matrícula activa; janela de acesso). Ficam com as imports antigas, por isso
  levam um aviso no cabeçalho — **não republicar sem migrar**.
- **RLS revista**: `applications` (inserção pública, leitura/gestão só ADMIN) e
  `institution_settings` (gestão ADMIN, leitura de pessoal). Nada a corrigir.

Revisão da RLS nas 46 tabelas de `public` (todas com RLS ligada e políticas), com o foco nas
escritas. Duas correcções ficaram na base (migração `019`) e uma terceira suspeita revelou-se já
resolvida:

- **Mensagens reescrevíveis.** A política de «marcar como lida» deixa remetente e destinatário
  fazerem `UPDATE` na linha, e nada impedia mudar o texto, o destinatário ou o reencaminhamento —
  dava para reescrever o histórico. Gatilho `messages_guard_content`: só `lido`/`status` mudam.
  Verificado com uma sessão de aluno (reescrever → bloqueado; marcar lida → aceite).
- **Candidatura nascia com o estado que o cliente quisesse.** `applications_public_insert` aceitava
  a linha inteira; bastava inserir `status: 'ACCEPTED'` com a chave pública. Agora só entra
  `PENDING`. Verificado com o papel `anon` (PENDING aceite, ACCEPTED recusado).
- **Escalada por `users`**: a política deixa cada conta editar-se, mas o gatilho
  `trg_prevent_self_privilege_escalation` já recusava mudar `role`/`status` sem ADMIN — verificado,
  sem alterações (e sem gatilho a dobrar).

### 9. Criar curso: categorias a sério e o fim dos dados inventados — **feito**

O formulário de criar curso do professor trazia três categorias escritas no código — «Direito
Corporativo», «Setor Extrativo», «Oratória Escrita» — que não existem na academia, e uma moldura de
texto inventado («Formulário Ministerial», «matrículas diretas aos juristas de Luanda e Huambo»).

- **Categorias passam a ser dados.** Tabela `course_categories` (migração 020): nome único sem
  distinguir maiúsculas nem acentos, autor, `is_active`. Lê toda a gente (a montra mostra a
  categoria), cria qualquer professor ou administração, edita quem a criou ou a administração,
  apaga só a administração. Começa **vazia de propósito** — inventar categorias foi o problema.
  O seletor (`components/course/CategoryPicker.tsx`) deixa criar a categoria ali mesmo e diz que
  fica disponível para os outros professores; é o mesmo no formulário do professor e no editor de
  curso da administração.
- **Formulário reescrito**: título, descrição breve, mensalidade, categoria, duração. Sem subtítulo,
  horário ou público-alvo inventados. O botão só activa com título e categoria.
- **O preço deixou de ser decoração.** `academicService.createCourse` descartava-o (o formulário
  pedia e a base nunca recebia) e a edição rápida em «Meus cursos» também não o gravava. Passa a
  ser lido com `parseKz` (ponto = milhar, vírgula = decimal) e gravado; em branco fica «a combinar»,
  nunca zero.
- **Varredura dos valores de enchimento no portal do professor**, que mostravam mentiras em todos
  os cursos: `price: 'Grátis'`, `72 Horas Letivas`, `Terças e Quintas`, `'Híbrido'`, `'Intermédio'`,
  `'Geral'`, `'Em breve'`, `'12 Semanas'`. Foi o mesmo trabalho que o portal da administração já
  tinha tido (§3) — este ficara para trás; `types.ts` passa a ter os campos de montra opcionais e o
  que falta mostra-se como falta.
- **Saíram também**: uma biografia de uma pessoa real escrita no código como valor inicial do perfil
  de qualquer professor; a «verificação de diploma» simulada que respondia `DIPLOMA RECONHECIDO
  (SIMULADO)` com nomes inventados; e o tratamento de «jurista» como sinónimo de aluno.
- **Verificado na base com uma sessão real de professor**: criar categoria → criar curso com ela →
  preço em `450000.00`, tudo dentro de uma transacção anulada. Com o papel `anon`: lê categorias,
  não escreve nenhuma.
- 13 testes novos: `lib/utils/currency.ts` (6) e `lib/courses/category.ts` (7).

### 10. Auditoria ao portal do professor: um criador de cursos e acessibilidade a sério — **feito**

O que o professor relatou não era um sintoma isolado: o portal tinha crescido por acumulação e cada
peça foi montada à parte. Duas correcções de fundo e uma passagem de acessibilidade medida.

- **Dois criadores de curso, não um.** Além do editor (`CourseEditorModal`, partilhado com a
  administração), havia um separador «Criar curso» com um **formulário diferente** — outros campos,
  outro serviço (`courseService` em vez de `academicService`), outra ideia de preço — e ainda um
  `hooks/useTeacherCourses.ts` a duplicar a listagem. O separador e o hook foram apagados; ficou um
  caminho único, já com categorias da base (§9).
- **Edição «rápida» que nunca abria.** Em «Meus cursos» havia estado de edição
  (`editingCourseId` + cinco campos) e o botão «Guardar» respectivo, mas nada atribuía
  `editingCourseId` — o código existia para uma funcionalidade que não se conseguia usar. Foi
  removido em vez de reanimado: quem edita um curso usa o editor completo.
- **Etiquetas.** 75 campos do portal foram verificados um a um; **40 não tinham nome acessível**
  (só texto solto ao lado, ou nada). Todos passaram a ter `aria-label` ou `label htmlFor`+`id` —
  formulário de aula, notas, presenças, avaliações, filtros de alunos, rubricas, editor de curso e
  seletor de categorias. Contagem final: **0 campos sem etiqueta em 75**.
- **Botões.** 47 botões não tinham `type`: dentro de um `<form>` o valor implícito é `submit`, o que
  fazia botões de acção (apagar, mudar estado, abrir) submeterem o formulário. Passaram a
  `type="button"`; 6 que **são** submissão foram repostos em `type="submit"` com `aria-label`.
- **Alvos que não eram botões.** O título do cartão de curso (um `<h4>` clicável) e o bloco de
  alunos (uma `<div>` clicável) passaram a `<button>`; os três alternadores de estado levam
  `aria-pressed`.
- **Contraste.** Quatro botões dourados com texto creme (`InstructorCalendarTab`, «Matricular
  Aluno», «Outorgar», a acção de alunos) passaram a texto escuro. O resto dos `bg-gold-600` do
  portal já combinava com `text-ink-900`; os pares `dark:bg-gold-600 text-cream-100` do editor de
  curso são seguros porque o texto claro só se aplica no modo claro, sobre `bg-ink-900`.
- **Texto.** Saíram as referências à infraestrutura que o professor não tem de conhecer
  («guardado no Supabase», «reajustado no Supabase», «deletar»), o tom publicitário do cabeçalho
  («Gestão Ágil», «acelere o lançamento») e uma frase de descrição inventada que aparecia em cursos
  sem descrição.
- **Como foi medido.** `components/instructor/portalA11y.test.tsx` corre o `axe-core` sobre o
  portal montado em quatro estados — lista, vazio, pesquisa sem resultados e gestão de alunos de um
  curso — e exige **zero violações**. O próprio teste foi validado contra um DOM deliberadamente
  quebrado (detecta `button-name`, `image-alt`, `label`), para não passar por não olhar. A regra
  `color-contrast` fica desligada: o jsdom não calcula cores, e afirmar contraste a partir dele
  seria mentira — daí a revisão manual do ponto anterior.
- Verificação: `tsc` limpo, **206 testes em 31 ficheiros**, `eslint` 0 erros, `vite build` ✓.

### 11. Mensagens: a regra é a turma, e quem decide é o servidor — **feito**

O professor pediu a lógica de mensagens: administração a todos; aluno só aos colegas
da turma; professor aos alunos das suas turmas e à administração; administração com
envio em massa e comunicados. O ecrã dizia uma coisa e a base fazia outra.

- **A regra vivia em dois sítios e nenhum servia.** `can_send_message` só conhecia o
  curso (`courses.teacher_id` + `enrollments`) e recusava tudo o resto: um aluno não
  podia escrever a um colega de turma nem à administração. O `permissions.ts` dizia o
  contrário — o ecrã mostrava contactos que falhavam ao enviar, porque quem decide é a
  política de INSERT.
- **A lista de contactos era impossível de calcular no browser.** `getAllowedContacts`
  lia `users` e `enrollments`; a RLS de `users` mostra ao aluno apenas o próprio registo
  e os professores que o leccionam, e a de `enrollments` só as matrículas próprias. Sem
  ver as matrículas dos outros, não há colegas de turma. Passou a ser uma RPC.
- **Migração `021`**: `messaging_shared_groups(a,b)` (turmas e cursos em comum),
  `can_send_message` reescrito e `messaging_contacts()` — a lista que o ecrã mostra é
  a mesma que o INSERT aceita. `messaging_profiles(ids)` devolve nome, e-mail, papel e
  foto sem abrir a tabela `users` (era por isso que uma conversa com um colega de turma
  desaparecia da lista de conversas).
- **A tabela:**

  | Quem      | Escreve a                                                       |
  |-----------|-----------------------------------------------------------------|
  | ADM       | toda a gente                                                    |
  | PROFESSOR | alunos das suas turmas/cursos, professores e administração      |
  | ALUNO     | colegas de turma/curso, docentes dessas turmas, administração   |

  Uma conversa já aberta continua aberta dos dois lados — só a primeira mensagem tem
  de passar a regra. Sem isso, as conversas anteriores à mudança ficavam fechadas.
- **Turma ou curso**: a academia usa as duas formas (`course_sections` +
  `section_enrollments` na vida académica, `courses` + `enrollments` na matrícula do
  portal). A regra aceita ambas; partilhar qualquer uma das duas chega.
- **No ecrã**: a lista de conversas passa a mostrar, por baixo das conversas, «Pode
  escrever a» com os contactos que ainda não têm conversa (papel + turma). O «Nova
  conversa» agrupa por Administração/Professores/Alunos e pesquisa por nome, e-mail ou
  turma. O envio em massa ganha selecção por papel («Alunos · 12/40»), «seleccionar
  visíveis» e relata quantas mensagens foram entregues em vez de falhar em silêncio.
- **Comunicados.** A tabela `announcements` só o professor a lia, no mural dele: um
  comunicado da administração não chegava a ninguém. Passa a haver um painel
  «Comunicados» — a administração escreve e escolhe o destino (toda a academia, só
  alunos, só professores); alunos vêem no ecrã de mensagens. Corrigido também
  `getAnnouncements('ALL')`, que significava «destinatários = ALL» e escondia da própria
  administração os comunicados dirigidos só aos alunos.
- **Verificado na base, com sessões reais de cada papel** (transacções anuladas): as 11
  combinações da tabela deram o esperado; a lista de contactos de um aluno devolveu os
  administradores, o professor dele e o colega de turma, e não o aluno de outra turma;
  um INSERT de aluno para aluno de outra turma foi recusado pela RLS (`42501`); o mesmo
  INSERT para um colega de curso passou; um par sem turma passou a poder responder
  depois de existir conversa.
- Testes: **16 novos** — `messageService.getAllowedContacts` (5: chama a RPC, traduz as
  turmas, não inventa, valida UUID, propaga o erro), contactos no ecrã (10) e a regra de
  conversa em `permissions.test.ts`.

### 12. Entrar e recarregar: dois erros que faziam a aplicação parecer avariada — **feito**

- **O «Entrar» podia ficar dez minutos a rodar.** O `fetch` do browser não tem
  tecto: numa ligação lenta o `signInWithPassword` ficava pendurado e o botão
  dizia «A entrar…» indefinidamente. Tecto de **20 s** no cliente Supabase
  (`fetchWithTimeout`), maior (120 s) quando o corpo é um ficheiro, para não
  tornar impossível carregar material. Passado o tecto, a mensagem diz o que se
  passou e o botão passa a «Tentar novamente».
- **Erros em inglês e por categoria.** `lib/utils/authFailure.ts` traduz cada
  falha: sem rede, tempo esgotado, credenciais erradas, demasiadas tentativas
  (429), serviço em baixo (5xx), e-mail por confirmar, conta suspensa, sessão
  expirada, palavra-passe fraca. Cada uma diz se vale a pena repetir. O
  formulário mostra os segundos a correr, avisa aos 5 s («A ligação está lenta»)
  e aos 12 s («A desistir em breve»), e verifica `navigator.onLine` antes de
  gastar tempo num pedido que não pode sair do dispositivo.
- **Recarregar dava «This page doesn't exist».** A SPA tem caminhos reais
  (`/mensagens`, `/aluno`, `/professor`, `/admin`) e não havia reescrita no
  servidor: um pedido directo a `/mensagens` batia no 404 da Vercel. `vercel.json`
  passa a devolver `index.html` para qualquer caminho (os ficheiros estáticos
  continuam a ser servidos primeiro).
- **`/mensagens` não existia na aplicação.** O caminho estava no router mas não no
  `App`: caía no `default` e mostrava a página inicial com cabeçalho de marketing.
  Passa a abrir o painel de cada papel no separador das mensagens.
- **Recarregar perdia o sítio.** O separador activo passa a viver no `?tab=`
  (`lib/portalTab.ts`): `/aluno?tab=messages`, `/admin?tab=utilizadores`, etc.
  Recarregar devolve a pessoa ao mesmo ecrã, e cada ecrã do painel é um link que
  se pode guardar. Um `?tab=` inventado cai no separador inicial.
- **Sessão instável parecia conta expulsa.** Ao recarregar, uma falha a ler o
  perfil era tratada como «não há perfil»: a pessoa entrava como ALUNO — mesmo
  sendo professora — ou era atirada para o login. Agora o erro sobe
  (`sessionError`), o `AuthGuard` mostra «Não foi possível confirmar a sua
  sessão» com **Tentar novamente**, e a sessão mantém-se guardada.
- **Endereços errados passam a ter uma página própria** (`/404`), em vez de
  mostrarem a página inicial sem explicação.
- **Aviso de ligação** (`NetworkNotice`): banner discreto quando o dispositivo
  fica sem rede e confirmação quando volta.
- **O «Entrar» da barra parecia texto.** Ganhou contorno e preenchimento no hover,
  e enquanto a sessão é confirmada mostra «A verificar…» em vez de «Entrar» para
  logo mudar — um botão que pisca parece avaria.

Verificação: `tsc` limpo, **245 testes em 37 ficheiros**, `eslint` 0 erros,
`vite build` ✓. Trinta e quatro testes novos: falhas de autenticação (12), `?tab=`
(10), `AuthGuard` (4), formulário de entrada (4) e rotas (4). Recarregamento provado no servidor de
desenvolvimento: `/`, `/mensagens`, `/aluno`, `/admin`, `/professor` e
`/aluno?tab=messages` devolvem a aplicação com 200.

### 13. O poder administrativo: cada acesso, cada página, cada aula — **feito**

A administração via nomes e papéis. Não sabia *se* a pessoa entrava, *quando*,
*quantas vezes*, *que páginas* abria, *que aulas* via — nem *se tinha aulas*.
Sem isso não há gestão, há uma lista de contactos.

**O que passa a ser registado** (`activity_events`, append-only):

| Acontecimento | Quando entra | Serve para |
|---|---|---|
| `SESSION_START` | primeira vez que a sessão de autenticação fica conhecida naquela aba | quantas vezes entrou, a que horas |
| `PAGE_VIEW` | cada mudança de página ou de separador do painel (a mesma página em 15 s não repete) | que páginas viu, onde estava da última vez |
| `LESSON_OPEN` | ao abrir uma aula | que aulas viu, e quais nunca abriu |
| `VIDEO_PROGRESS` | de 15 em 15 s enquanto o vídeo reproduz | quanto tempo viu (não quanto o vídeo dura) |
| `LESSON_COMPLETE` | ao marcar uma aula como concluída | progresso real, não declarado |
| `MATERIAL_OPEN`, `MESSAGE_SENT`, `SESSION_END` | no momento do uso | restantes movimentos |

**O que nunca é registado:** o texto de mensagens, notas, palavras-passe, teclas.
O registo guarda o acontecimento, o caminho, a entidade e a duração. O
dispositivo é resumido em duas palavras («Chrome · Android»), não o user-agent
inteiro.

**Quem lê o quê** — as funções SQL confirmam o papel antes de devolver linhas
(`admin_guard` → 42501), e cada pessoa só pode inserir acontecimentos **seus**
(e com a conta activa). Provado por três tentativas na base: administrador lê,
aluno recebe 42501 ao chamar a análise, aluno recebe 42501 ao tentar escrever um
acontecimento em nome de outro.

**O que a administração passa a ver:**

- **«Actividade»** (separador novo): sessões, pessoas activas, páginas, tempo de
  vídeo; entradas por dia; contas por papel; a que horas a academia é usada; quem
  mais entra; e os cursos com alunos, aulas e conclusões.
- **«Utilizadores»**: três colunas novas — sessões no período escolhido (7/30/90
  dias), último acesso com a página onde estava, e aulas/vídeo.
- **Ficha individual** (abre da tabela ou do ranking): perfil, último acesso real
  (`auth.users.last_sign_in_at` mais o registo próprio), série diária, mapa de
  calor dia×hora, aulas vistas/por ver/concluídas, cursos com progresso, notas,
  presenças, e a lista completa de acessos com filtro e exportação CSV.

**Gestão individual, sem tocar em palavras-passe:** mudar papel, suspender ou
reactivar, matricular e remover matrículas, enviar aviso, e **pedir** que a pessoa
troque a palavra-passe no próximo acesso. A administração continua a não a ver
nem a repor — está escrito no ecrã e não há controlo para o contrário.

**Gráficos reutilizáveis** (`components/charts/`): `ChartFrame` (moldura com
legenda, estado vazio e tabela «Ver os números»), `TrendChart` (área, evolução),
`BarsChart` (categorias), `DonutChart` (parte de um todo), `RankBars`
(classificações em HTML puro) e `ActivityHeatmap` (dia×hora em cinco degraus, não
num gradiente contínuo). Paleta própria para os dois temas — o ouro que serve
sobre papel desaparece sobre navy, por isso o modo escuro usa outro traço. Com
`recharts` por baixo, carregado em pedaços separados: a biblioteca só é
descarregada por quem abre a análise (o painel de administração caiu de 618 kB
para 87 kB e os gráficos ficaram num ficheiro próprio).

**Honestidade dos números:** sem registos, o cartão diz «ainda não há acessos
registados neste período» — não desenha uma linha a zero, que é indistinguível de
«ninguém aparece». O histórico arranca com as 10 sessões reais que o GoTrue já
tinha em `auth.sessions`; daí para a frente, conta-se.

Verificação: `tsc` limpo · **282 testes em 43 ficheiros** (35 novos: registo 9,
leitura/CSV 14, moldura dos gráficos 4, página de actividade 3 e auditorias de
acessibilidade 5) · `eslint` 0 erros
· `vite build` ✓ · `npm run validate:supabase` ✓ (22 migrações) · migração 022
aplicada na base de produção, com leituras e recusas provadas por SQL.

## Ordem

2 → 3 → 4 → 5 → 6, com a 7 (reparação do `admin-users`) a correr em paralelo: sem ela a 4 não se usa. A 3 depende da 2 (o mesmo andaime) e a 4 é a que destranca o resto: sem
contas geridas pela administração, ninguém experimenta o sistema a sério.
