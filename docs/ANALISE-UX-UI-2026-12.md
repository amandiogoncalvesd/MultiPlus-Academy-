# Análise UX/UI — MultiPlus Academy

**Data:** 07 de dezembro de 2026
**Âmbito:** aplicação Vite + React 19 (`src/`), design system (`design-system/`), documentação de design (`docs/`) e build de produção
**Método:** leitura integral do código de UI (≈23.800 linhas em `src/`), auditoria de tokens/classes, análise de contraste (fórmula WCAG 2.1), build de produção e smoke test em servidor de preview
**Branch analisada:** `arena/6f23e650-multiplus-academy` (base `43df49d`)

---

## 0. Sumário executivo

A MultiPlus Academy tem **ambição visual alta e uma base técnica razoável**, mas o produto ainda não tem uma experiência coerente. O padrão dominante hoje é: *polimento por tela, inconsistência entre telas*.

Pontos fortes reais:

- Identidade clara (navy + dourado, Playfair Display + Inter + JetBrains Mono) e um conjunto de utilitários de superfície bem pensado (`.ledger-panel`, `.ledger-eyebrow`, `.ledger-primary`, `.ledger-secondary`, `.ledger-input`).
- Acessibilidade já encaminhada em vários pontos: `skip-link`, `:focus-visible` global, `prefers-reduced-motion`, `role="log"` + `aria-live` no chat, *toasts* com `aria-live`, `role="dialog"` em várias modais, alvos de toque de 44 px nos fluxos públicos.
- Arquitetura de portais separada por papel (Aluno / Professor / Administrador) com *shells* dedicados e navegação em duas colunas.
- Build limpo, testes a passar, lint sem erros.

Problemas que mais custam ao utilizador (por ordem de impacto):

| # | Problema | Severidade |
|---|----------|-----------|
| 1 | Não há gestão de estado de carregamento no nível de página — "0 cursos" aparece igual a "a carregar" | 🔴 Crítico |
| 2 | Sem estado de erro recuperável nos portais — dados ausentes parecem "plataforma vazia" | 🔴 Crítico |
| 3 | Tokens e tamanhos de texto não existem no CSS gerado (`text-2xs`, `text-gray-450`, `bg-accent/8`, `neo-input`, `neo-button-gold`, `scrollbar-none`) | 🔴 Crítico (silencioso) |
| 4 | Contraste insuficiente em texto secundário (`neutral-400` = 2,49:1 em 325 usos; `slate-400` = 2,56:1 em 77 usos) | 🔴 Crítico |
| 5 | Splash de 2 s obrigatório em todas as cargas + entrar em *fullscreen* no login | 🟠 Alto |
| 6 | Temas e superfícies divergentes entre portais (3 navy diferentes, 3 tokens de item ativo diferentes) | 🟠 Alto |
| 7 | Escalas tipográficas minúsculas (`text-[8px]`, `text-[9px]`, `text-[10px]`) como padrão de UI | 🟠 Alto |
| 8 | Navegação sem URL, sem histórico, sem *deep link*, sem partilha de estado | 🟠 Alto |
| 9 | Fluxos incompletos/enganadores (newsletter, pesquisa, *share*, reposição de palavra-passe, notificações ao candidato) | 🟠 Alto |
| 10 | Conteúdo fictício (blog, formadores, currículo sintético) apresentado como real | 🟠 Alto |
| 11 | Formulários: `autocomplete` inexistente, `label` sem `htmlFor`, `focus:outline-none` anulando o foco global | 🟡 Médio |
| 12 | Densidade e hierarquia: componentes "Deus" (774–1.219 linhas), 15–48 `useState` por portal | 🟡 Médio (manutenção → UX) |

**Nota global de UX/UI (escala 0–10): 5,5**
- Consistência visual: 4,5
- Hierarquia e densidade: 6,0
- Acessibilidade: 6,0
- Feedback e estados: 3,5
- Mobile: 6,5
- Confiança/percepção de produto real: 4,0

---

## 1. Contexto técnico relevante para a UX

- **App real:** `src/` é uma SPA Vite (`vite.config.ts`, React 19, Tailwind 4 via `@tailwindcss/vite`). O `README.md` descreve um monorepo Next.js 15 + NestJS + Firebase que **não é o que corre**. Há também `docs/` e `PLANO_MESTRE_LMS.md` com histórico de decisões contraditórias (paleta `#0A2E5D`/`#C89B3C` no README vs `#1C1917`/`#A16207` no `index.css` e no `MASTER.md`).
- **Navegação:** `App.tsx` usa `useState<PageId>` e `switch`. Não existe router, `history.pushState`, hash, nem `document.title` por rota.
- **Dados:** Supabase real (`src/lib/supabase/client.ts`), mas com fallback silencioso para um cliente placeholder quando faltam `.env` — a app arranca, não autentica e mostra mensagens genéricas.
- **Build de produção medido:** `index` 400 kB (112,67 kB gzip), CSS 159,84 kB (23,54 kB gzip), `vendor-supabase` 209 kB, `vendor-motion` 136 kB. O CSS de 160 kB é sintoma de **mistura Tailwind 4 CSS-first com um `tailwind.config.js` legado em `packages/config`** e de estilos utilitários por componente.
- **Qualidade:** `tsc --noEmit` → 1 erro (`'demo'` não existe em `PageId`); `eslint` → 0 erros / 42 warnings; `vitest` → 7 testes passam; testes de UI: apenas `Navbar` e `StudentTopbar`.
- **Ambiente de análise:** sem navegador headless no sandbox (`cdn.playwright.dev` bloqueado), logo a auditoria visual foi feita **por código, tokens e build**, não por *screenshots* de todos os ecrãs. O *build* de produção foi servido e validado (HTTP 200, título correto).

---

## 2. Arquitetura de experiência hoje

```text
PÚBLICO (Navbar + Footer, dentro de App.tsx)
  Início · Cursos · Formadores · Sobre · Blog · Contactos · Verificar Certificado
  CTAs: WhatsApp (verde) · Inscrição (dourado) · Portal

AUTENTICADO — ALUNO  (StudentPortal.tsx, 847 linhas)
  StudentSidebar (13 itens) + StudentTopbar + 13 abas
  Inclui "Sair" no rodapé da sidebar + menu de perfil na topbar (duplicado)

AUTENTICADO — PROFESSOR (InstructorPortal.tsx, 747 linhas)
  InstructorSidebar (4 grupos, 12 itens) + InstructorTopbar

AUTENTICADO — ADMIN (AdminPortal.tsx, 774 linhas)
  AdminSidebar (11 itens, com duplicação "Visão geral"/"Histórico") + AdminTopbar
```

Conclusão: a **estrutura conceptual é boa** (três contextos, uma linguagem), mas cada portal foi construído em momentos diferentes, com regras visuais e padrões de interação distintos. A UX é *por página*, não *por sistema*.

---

## 3. Design system e tokens

### 3.1 O que está certo

`src/index.css` define um `@theme` Tailwind 4 com paleta "Premium Black + Gold" e — mais importante — cinco utilitários de superfície que dão coerência aos dashboards:

```css
.ledger-panel  /* cartão com borda, radius 20px, sombra mínima */
.ledger-eyebrow /* etiqueta mono, 10px, dourada, borda esquerda */
.ledger-primary /* CTA 44px, mono 12px, navy */
.ledger-secondary
.ledger-input   /* 44px, radius 12px, foco dourado */
```

Este é o ativo mais valioso do design system atual. O problema é que **é usado por 39 ficheiros, mas não é obrigatório** — as páginas públicas e a `LoginPanel` continuam a escrever classes completas à mão.

### 3.2 Tokens que não existem (falha silenciosa)

Confirmado no CSS compilado (`dist/assets/css/index-*.css`):

| Classe usada | Usos | Definida no CSS? | Efeito |
|---|---|---|---|
| `text-2xs` | **44** | ❌ | Cai para `font-size` herdado (16px) — quebra densidade e hierarquia |
| `text-gray-450` | 7 | ❌ | Texto sem cor própria (herda) |
| `border-slate-150` | 2 | ❌ | Borda invisível |
| `bg-accent/8` | 2 | ❌ | Holofote decorativo desaparece |
| `neo-input` | 4 | ❌ | Inputs sem estilo (usado no modal de candidatura) |
| `neo-button-gold` | 1 | ❌ | Botão de submissão sem estilo dourado |
| `scrollbar-none` | 2 | ❌ | *Scrollbars* visíveis em filtros horizontais |

`text-2xs` é o caso mais grave: 44 ocorrências em botões, *badges* e etiquetas. Onde o autor esperava 11 px, o browser renderiza 16 px — o layout "respeita" mas a hierarquia desfaz-se de forma imprevisível.

**Correção mínima (1 linha em `@theme`):**
```css
@theme {
  --text-2xs: 0.6875rem; /* 11px */
  --color-gray-450: #9CA3AF;
  --color-slate-150: #E2E8F0;
}
```
E remover `neo-*`/`scrollbar-none` ou substituí-los por `.ledger-input` / `.ledger-primary`.

### 3.3 Paleta: três "navys" e zero governação

- `--color-ink-900` = `#151D29` (token)
- `#0B1629` usado **114 vezes** em *hardcode* (splash, sidebar, modais, Footer, botões)
- `#0C1828` e `#08101C` e `#16263C` no `InstructorSidebar`
- `#0A2E5D` (README) e `#101827` (dark) e `#1C1917` (68 usos)

O dourado também está fragmentado: `--color-accent #A16207` (**296 usos em hardcode**), `--color-gold-600 #BB8533` (legado), `--color-gold-400 #C99A47`, `#CA8A04` (15 usos) e `#E8C77C` nas sidebars. O `index.css` comenta explicitamente *"Legacy gold — being phased out"*, mas o legado continua em uso.

**Impacto UX:** o mesmo "cartão de destaque" tem navy/dourado ligeiramente diferentes em Início, Cursos, Aluno e Admin. O utilizador lê isso como descuido, não como intenção.

### 3.4 Tipografia

`Inter` + `Playfair Display` + `JetBrains Mono` é uma escolha coerente e "premium". A execução, porém:

| Tamanho | Ocorrências | Contexto típico |
|---|---|---|
| `text-[8px]` | 59 | etiquetas de sidebar, *eyebrows* |
| `text-[9px]` | 143 | *badges*, cabeçalhos de tabela, métricas |
| `text-[10px]` | 216 | quase tudo o resto (labels, botões, notas) |
| `text-[11px]` | 44 | corpo secundário |

Mais de **400 usos** de texto entre 8 e 10 px. Em ecrã de telemóvel de gama média (o alvo real em Angola) isto é **ilegível**, sobretudo com `font-mono` + `uppercase` + `tracking` largo. O `MASTER.md` define `--space-*` mas **nenhuma escala tipográfica**, e o `design-system` sugere Fira Code/Fira Sans que não são usados.

**Recomendação:** escala de 5 degraus (`11 / 13 / 15 / 20 / 28`), mínimo absoluto 11 px e 12 px em mobile; texto de UI *nunca* em `uppercase` abaixo de 12 px.

### 3.5 Contraste (WCAG 2.1, calculado)

| Par | Rácio | Veredicto |
|---|---|---|
| `--color-accent #A16207` em branco | **4,92:1** | AA (bom) |
| Branco sobre `#A16207` | **4,92:1** | AA (bom) |
| `neutral-400 #A1A4AC` em branco | **2,49:1** | ❌ Falha |
| `slate-400 #94A3B8` em branco | **2,56:1** | ❌ Falha |
| `gold-600 #BB8533` em branco | 3,22:1 | ❌ Falha para texto < 18,7 px |
| `#CA8A04` em branco | 2,94:1 | ❌ Falha |
| `border #D6D3D1` em branco | 1,49:1 | ❌ Falha como fronteira de controlo |
| `accent` em `cream-150 #F5F0EA` | 4,35:1 | ⚠️ Limite (falha para texto normal) |
| `text-cream-100/60` em `ink-900` (aprox. 3,65:1) | 3,65:1 | ⚠️ Só serve para texto grande |

Combinado com a secção 3.4: **o texto mais pequeno é também o de menor contraste**. É o pior cenário possível.

Nota: o teste E2E `e2e/public-home.spec.ts` faz `AxeBuilder.disableRules(['color-contrast'])` — ou seja, **a regra de contraste está desligada no CI**, pelo que estas falhas nunca aparecem no pipeline.

### 3.6 Iconografia e estados

- Lucide é usado de forma consistente (bom), sempre com texto na navegação (bom).
- Mas `TrendingUp` é reutilizado para *Dashboard*, *Notas* e *Progresso* na sidebar do aluno; `Activity` para *Visão geral* e *Histórico* no admin. Três itens diferentes com o mesmo ícone destroem a leitura rápida.
- Estados de cor (verde/amarelo/vermelho) na `AdminOverview` têm texto associado (bom), mas os *badges* de `APPLICATION_STATUS_META` usam `amber/sky/rose/stone` misturados com a paleta dourada (falta um sistema semântico único).

---

## 4. Layout, hierarquia e densidade

### 4.1 Primeira *viewport* por contexto

**Início (HomePanel, 1.189 linhas):** hero com `min-h-[calc(100dvh-64px)]`, `pt-16`, 7 secções com `py-24` → página com cerca de **7 ecrãs de altura** antes do Footer. O *hero* usa `StarBorder` animado nos dois botões. A hierarquia é boa (badge → H1 → sub → 2 CTAs → 3 provas), mas:
- os dois CTAs têm o mesmo peso visual (navy + *star border* animado vs. cinza + *star border* animado) e a página tem **outro CTA dourado no *navbar*** e um WhatsApp verde ao lado — **três ações concorrentes** na mesma *viewport*;
- os "trust badges" (MÉTODO / CEFR / SEDE) não são verificáveis nem ligam a nada.

**Cursos:** há pesquisa, filtro por modalidade e *cards*. Porém os cartões mostram dados **inventados no cliente** (`hours: '72 Horas'`, `schedule: 'Terças e Quintas, 18h30'`, `startDate: 'Em breve'`, público-alvo jurídico e módulos fixos), independentemente do curso real que vem do Supabase. Para um catálogo com mais de um curso, isto é informação errada — o maior risco de confiança no site público.

**Blog / Formadores:** `BLOG_POSTS` (3 artigos, datas de 2026) e `MAIN_INSTRUCTOR` são **dados estáticos** em `src/data.ts` apresentados como conteúdos institucionais reais. O `README` promete "Informação fictícia" removida; não é o caso.

**Portal do Aluno:** a *sidebar* tem **13 itens** (Dashboard, Videoaulas, Calendário, Manuais, Tarefas, Notas, Minha turma, Tutor, Certificados, Progresso, Avisos, Perfil, Ajustes) e a topbar tem pesquisa global, *streak*, tema, mensagens, avisos e menu de perfil. A primeira *viewport* é correta (hero de saudação + 4 métricas + próxima aula), mas a matriz de navegação é densa: 13 destinos + 6 ações globais. Três itens (`Notas`, `Progresso`, `Minha turma`) sobrepõem-se conceptualmente a `Dashboard`.

**Portal do Administrador:** a *sidebar* mistura níveis de abstração: `Visão geral` e `Histórico` usam o mesmo ícone, `Usuários` (pt-BR) entre `Pessoas` (no `VISUAL_NAVIGATION_AUDIT.md`) e `Utilizadores` (no `InstructorPortal`), `Configurações` e `Integrações` (que é uma página de estado, não uma operação).

**Portal do Professor:** `InstructorSidebar` tem 12 itens em 4 grupos, com `Turma e avaliação` e `Avaliações` lado a lado — ambiguidade direta sobre "onde corrijo trabalhos".

### 4.2 Componentes "Deus"

| Ficheiro | Linhas | `useState` |
|---|---|---|
| `CourseEditorModal.tsx` | 1.219 | — |
| `HomePanel.tsx` | 1.189 | — |
| `StudentPortal.tsx` | 847 | 15 |
| `AdminPortal.tsx` | 774 | **48** |
| `InstructorPortal.tsx` | 747 | **30** |
| `ChatShell.tsx` | 656 | 19 |

`AdminPortal` com 48 `useState` significa que cada alteração (abrir um painel, filtrar, mudar de aba) provavelmente re-renderiza o portal inteiro — e explica porque não existe estado de carregamento por secção. Do ponto de vista de UX, é a raiz de metade dos problemas da secção 5.

### 4.3 Escala e espaçamento

O `MASTER.md` define `--space-xs…3xl`, mas **não é usado**. Encontram-se `py-24` (7×) e `py-16` na home, `p-5`/`p-6`/`p-8` nos cartões, `rounded-[24px]` no hero, `rounded-3xl` na `LoginPanel`, `rounded-xl` nos *ledger*. Resultado: **raios e espaçamentos diferentes para o mesmo tipo de superfície**.

---

## 5. Estados de interface — o maior buraco

Foi feita uma procura sistemática a estados de carregamento, vazio e erro. O resultado:

- `skeleton` → **0 ocorrências**.
- `aria-busy` → **0 ocorrências**.
- 31 componentes têm *spinner* local, mas quase sempre como *fallback* de `Suspense` ou dentro de um botão.
- `AdminOverview` recebe `users/courses/enrollments/certificates` como *props* e **desenha imediatamente métricas a 0** enquanto o `AdminPortal` faz *fetch*. Num dia lento, o administrador lê "0 alunos, 0 cursos publicados" e a `attention` lista "Publicar um curso…" — **um falso alarme operacional**.
- O **Portal do Aluno** tem um vazio bonito para "sem cursos", mas dispara-o também durante o carregamento (`enrollments.length === 0` antes da resposta).
- Não existe **um único estado de erro recuperável** nos portais: se falhar `listApplications` ou `getCalendarEvents`, a consola fica com `console.warn/error` e a UI segue como se estivesse vazia.
- `CoursesPanel` tem `loading` mas a lista cai para `COURSES_LIST` estática — o utilizador nunca sabe se está a ver dados reais.

**Padrão a implementar (obrigatório em todas as vistas com dados remotos):**

```tsx
if (status === 'loading')  return <SkeletonList rows={4} />;      // forma do conteúdo, não spinner de ecrã
if (status === 'error')    return <InlineError onRetry={reload} />; // mensagem humana + ação
if (!data.length)          return <EmptyState action />;            // vazio real, com CTA
return <Content data={data} />;
```

Este trio — **skeleton / erro com retry / vazio com CTA** — é o que mais aproxima a plataforma de um produto "acabado".

### Outros estados em falta

- **Offline/PWA:** existe `sw.js` (estratégia *network-first* com *fallback* para `/index.html`) e prompt de instalação (`AppExperiencePrompt`), mas não há indicação de "está offline" nem *cache* explícito de rotas do LMS. O utilizador em rede instável vê um ecrã em branco.
- **Sessão expirada:** `AuthGuard` redireciona para login, mas o contexto (porque fui expulso? o que perdi?) não é explicado.
- **Submissão longa:** botões alternam texto ("A Efetuar Reserva Curricular…"), o que é bom, mas não há `aria-busy` nem bloqueio de duplo envio fora do `disabled` local.

---

## 6. Formulários e micro-interações

### 6.1 Login / Registo (`LoginPanel.tsx`)

- **Peça central:** o *submit* de login chama `document.documentElement.requestFullscreen()` (`src/lib/ui/immersive.ts`). O utilizador autentica-se e a **janela do browser entra em ecrã inteiro sem aviso**; em iOS Safari nem é suportado. É uma decisão hostil e inesperada. Recomendação: remover; se se quiser um "modo foco", oferecê-lo como preferência.
- `label` sem `htmlFor` (5 de 5) ⇒ o leitor de ecrã lê "editar texto"; o E2E usa `getByLabel`, que **funciona por acidente** (o `input` está dentro do *scroller*), não por associação.
- `autoComplete` → **0 ocorrências** no projeto; sem `autoComplete="email"` / `"current-password"`, gestores de palavra-passe e o preenchimento automático no telemóvel não funcionam — custo altíssimo em mobile.
- Sem "Esqueci-me da palavra-passe": `authService.recoverPassword` **existe**, está exposto no `AuthProvider`, mas o único ecrã de login **não o usa**.
- `type="password"` sem *toggle* de visibilidade.
- `focus:outline-none` + `focus:border-[#A16207]`: o `outline-none` (68 usos no projeto) **anula o `:focus-visible` global**, deixando utilizadores de teclado sem indicador em vários inputs e botões.
- Texto legal longo ("Padrão de Segurança Estrito: … criptografia ponta a ponta…") é *marketing* num ecrã de autenticação e ocupa espaço útil.
- O botão "Área de Membros" e o `StarBorder` animado em redor do cartão de login puxam a atenção para a borda, não para o formulário.

### 6.2 Modal de candidatura (`App.tsx`, ~200 linhas)

É o principal *funnel* comercial e tem defeitos graves:

1. **Duas ações contraditórias no mesmo modal**: "Concluir e Fechar" e "Reabrir E-mail de Confirmação".
2. **O utilizador é forçado a abrir o cliente de e-mail**: após gravar no Supabase, a app faz `window.location.href = mailto:…`. Quem não tem e-mail configurado no telemóvel (comum) fica com o fluxo bloqueado. E, se o cliente de e-mail não abrir, o candidato **nunca recebe confirmação**.
3. **Nenhuma notificação ao candidato pelo sistema**: `applicationService` atualiza o `status` mas não envia e-mail nem *push*; só a secretaria é avisada.
4. **Sem `role="dialog"` / `aria-modal` / *focus trap*** e `Esc` não fecha este modal (apenas o da navbar).
5. Copy ambíguo: "Correio Eletrónico Coletivo", "Modalidade de Estudo Selecionada", "A Efetuar Reserva Curricular…", "Finalizar Solicitação de Vaga" — linguagem administrativa que descreve o processo interno, não o benefício para o candidato.
6. Classes `neo-input` / `neo-button-gold` sem CSS (ver 3.2): os *inputs* deste modal **não têm o estilo do resto da app**.

### 6.3 Notificações e feedback

- Bom: `Toast` com `aria-live="polite"` e barramento global (`toast.*`) usado em 29 componentes.
- Mau: a pesquisa global do aluno (`handleGlobalSearchSubmit`) faz *matching* por palavras-chave em `if/else` e responde com "A pesquisar no currículo por… Nenhuma referência letiva directa correspondente." — **parece uma pesquisa a sério e não é**. O utilizador perde confiança na barra de pesquisa para sempre.
- Mau: "Newsletter" do *Footer* mostra "✓ Grato pelo interesse! O seu email foi registado" mas `handleNewsletter` só faz `form.reset()` e `setSubscribed(true)` — **nada é enviado para lado nenhum**.
- Mau: *bookmarks* do blog são `useState` em memória (perdem-se ao mudar de página), e `Share2` não tem handler.
- Mau: `StudentTopbar` pede `title="Mudar visual cor"`.

---

## 7. Navegação e arquitetura de informação

### 7.1 Sem URL

Todo o estado de navegação vive em `useState`. Consequências diretas de UX:

- **Recarregar** volta sempre a `home`; o aluno perde o contexto.
- **Não há link partilhável** para um curso, uma aula, um certificado ("Minha turma" não é *deep-linkable*).
- **Botão "Voltar"** do browser sai da plataforma (ou não faz nada) em vez de voltar ao ecrã anterior — comportamento que os utilizadores assumem como garantido.
- **SEO**: `index.html` tem `og:` estático e não há `document.title` dinâmico; todas as páginas partilham o mesmo título. Para uma instituição que vive de candidaturas, isto é perda de aquisição.
- O `ProtectedRoute` redireciona para `login`, mas o destino original **não é guardado** ⇒ depois de autenticar o utilizador volta a `home`, não ao ecrã que pediu.

**Ação:** adotar um router (`react-router`/`TanStack Router`) com rotas `/`, `/cursos`, `/cursos/:slug`, `/verificar`, `/aluno/*`, `/professor/*`, `/admin/*`, `NotFound`, e `useSearchParams` para filtros. É a mudança estrutural com melhor retorno UX/esforço do projeto.

### 7.2 Consistência entre portais

| Aspeto | Aluno | Professor | Admin |
|---|---|---|---|
| Sidebar | `bg-ink-900` | `#0C1828` | `bg-ink-900` + `ink-750` |
| Item ativo | `bg-accent` (dourado, texto branco) | `bg-[#C99A47]` (texto navy) | `bg-accent` |
| Grupos na nav | não | sim (4) | não |
| `aria-current` | ❌ **0** | ✅ 1 | ✅ 1 |
| Rodapé da sidebar | "Sair" | avatar + "Sair" | avatar + "Sair" |
| Tema | dark + alto contraste | dark | dark |

Três sidebars, três linguagens. Para o utilizador que é Professor e Aluno ao mesmo tempo, a app "muda de produto" ao trocar de papel.

### 7.3 Mobile

Pontos positivos: alturas de 44 px nos fluxos públicos, `font-size: 16px` em inputs abaixo de 640 px (evita o *zoom* do iOS), tabelas do admin com ***cards* alternativos** (`xl:hidden`) — excelente decisão.

Pontos negativos:
- A navegação do aluno em mobile continua a ser um *drawer* de 240 px com **13 itens** (o `VISUAL_NAVIGATION_AUDIT.md` recomenda "drawer contextual", não uma cópia do desktop). Não existe *bottom navigation* para as 4 ações primárias (Início, Aulas, Tarefas, Mensagens).
- A pesquisa global do aluno, o *streak*, o tema, as mensagens, os avisos e o perfil coexistem na *topbar* em ecrã pequeno.
- `text-[8px]/[9px]` em navegação mobile (ver 3.4).
- `100dvh` bem tratado em `index.css` (bom), mas `ChatShell`/`VideoPlayer` merecem revisão de altura com teclado aberto.

### 7.4 Duplicação de ações

- "Sair" está na *sidebar* **e** no menu de perfil da *topbar*.
- "Mensagens" está na *sidebar*, na *topbar* e no `PageId` global.
- No admin, `Visão geral` e `Histórico` partilham ícone e vizinhança.

---

## 8. Acessibilidade (além do contraste)

**Implementado**
- `skip-link` para `#main-content` com `tabIndex={-1}` (bom).
- `:focus-visible` global com 3 px dourado e `prefers-reduced-motion` global (bom).
- `role="log"` + `aria-live="polite"` no `ChatWindow` (bom).
- `role="dialog"` em 7 pontos; `Escape` em 7 pontos.
- `alt` presente em **42/42** `<img>` (bom).
- `aria-current` em Admin/Instructor; botões com `aria-label` na `Navbar` e topbars.

**Falhas**
1. **Contraste** (secção 3.5) — sistemático e ignorado no CI por `disableRules(['color-contrast'])`.
2. **Foco**: `focus:outline-none` em 68 sítios remove o anel; em botões com `bg-accent`, o anel dourado sobre dourado desaparece.
3. **Modais**: o modal de candidatura e o de detalhe de curso (`CoursesPanel`) não têm `role="dialog"`, `aria-modal`, *focus trap* nem retorno de foco. Fecham com clique no *overlay* mas não com `Esc`.
4. **Labels**: `LoginPanel` 0/5 `htmlFor`; `Footer` *newsletter* sem `label`.
5. **`aria-live`** só em 2 sítios: mensagens de erro de formulário, resultados de pesquisa e o resultado de verificação de certificado **não são anunciados**.
6. **`aria-selected`/`role="tablist"`** ausentes nas barras de abas dos portais (são `<button>` + `activeTab`).
7. **Animação**: `prefers-reduced-motion` cobre CSS, mas `motion/react` e `gsap` continuam a animar em JS (não há `MotionConfig` nem `useReducedMotion`). *Toasts* e transições de página mantêm-se.
8. **Idioma misto**: `lang="pt-AO"` está certo, mas a UI alterna **pt-PT e pt-BR** sem critério — `Usuários` (19×) vs `Utilizador` (24×), `senha` (10×) vs `palavra-passe` (2×), `não informado` (3×) vs `não preenchido`. Para um produto angolano, `Usuário/Senha` soa a *software* importado; para leitores de ecrã, prejudica previsibilidade.

---

## 9. Linguagem, tom e confiança

O tom oscila entre **institucional sério** ("Excelência Académica", "Registo operacional", "Padrão de Segurança Estrito") e **startup**: "A Efetuar Reserva Curricular…", "Alternar entre telas claras e escuras anti-fadiga ocular", "Personalize as métricas de contraste e o visual geral do Portal LMS para melhor conforto no Huambo".

A frase *"Personalize … para melhor conforto no Huambo"* é um exemplo perfeito do problema: **a localização está a ser usada como adjetivo de marketing dentro de um ecrã de configurações**, onde o utilizador só quer "Tema: claro/escuro". O `docs/VISUAL_NAVIGATION_AUDIT.md` já aponta no caminho certo ("métricas são acionáveis ou não aparecem").

Outros sinais de "demo" que custam confiança:
- `docs/` e `README` descrevem uma stack que não existe (Next.js/NestJS/Firebase/Turborepo) enquanto a app é Vite + Supabase.
- `design-system/MASTER.md` prescreve Fira Code/Fira Sans e uma paleta diferente do `index.css`.
- Termos de Uso / Política de Privacidade no *Footer* apontam para `#`.
- Datas: `data.ts` tem `startDate: 'Outubro de 2026'` e blog em maio/junho de 2026 — **já no passado** relativamente a hoje (dezembro de 2026). Um site institucional com datas vencidas é o sinal mais óbvio de abandono.
- Preços aparecem como `'350.000 Kz'` / `'450.000 Kz'` em *strings* de _placeholder_ no admin/instrutor, sem formatação `Intl.NumberFormat('pt-AO', { currency: 'AOA' })` (o `packages/utils` promete isto e **não é importado por `src/`**).
- Não há qualquer menção a **formas de pagamento** (Multicaixa/transferência), que é a primeira pergunta de um candidato angolano.

---

## 10. Performance percebida

- **Splash 2 s em cada arranque**, sem *skip* e sem memória (não usa `sessionStorage`). Em telemóvel de gama média com 4G, o utilizador espera 2 s + *download* do `index` (112 kB gzip) + `vendor-supabase` (55 kB gzip) antes de ver o *hero*, que **anima de novo** (fade/slide de cada bloco). É a maior perda de primeira impressão da app.
- **`gsap` entra no *bundle* de entrada** via `StarBorder` (usado em 11 componentes, incluindo o *hero*, o `Footer` e o `LoginPanel`). Isto é 70 kB (+28 kB gzip) para um borda animada — e o `StarBorder` ainda corre uma *timeline* infinita por instância (a `HomePanel` usa-o 2×, a `LoginPanel` 1×, o `Footer`…).
- `manualChunks` separa `react`, `motion`, `supabase`, `lucide`, `pdf`, `gsap` — bem — mas `vendor-gsap` é carregado no primeiro *paint* por causa do `StarBorder`.
- Fontes: *Google Fonts* com `<link>` implícito via `@import` no CSS (bloqueia o *render* em redes instáveis; sem `font-display` explícito). Em Angola, com *links* internacionais lentos, isto pesa.
- `StudentPortal` faz `setInterval(…, 1000)` para o relógio ⇒ **re-render do portal completo 60×/minuto**, incluindo listas e gráficos. Com 48 `useState` no admin e 15 no aluno, isto é energia de bateria gasta a atualizar um relógio.
- `vite build` gera *sourcemaps* em produção (`sourcemap: true`) — 1,3 MB de `.map` no `dist`, útil para o *debug*, mas pesa na distribuição pública.

**Meta realista percebida:** LCP < 2,5 s em 3G rápido, sem splash obrigatório, *hero* sem animação bloqueante, fontes `display=swap` + `preconnect`.

---

## 11. Auditoria por ecrã (resumo)

| Ecrã | O que funciona | O que falha | Prioridade |
|---|---|---|---|
| **Início** | Hero claro, prova social, identidade forte | 7 ecrãs de altura, 3 CTAs concorrentes, *StarBorder* em tudo, datas vencidas | P1 |
| **Cursos** | Pesquisa + filtro, *cards* com modal | Dados de currículo **inventados** no cliente; modal sem *a11y*; preço ausente | **P0** |
| **Formadores** | Página de perfil detalhada | Um só formador *hardcoded*; tom de marketing > credibilidade | P2 |
| **Sobre** | Missão e valores estruturados | Globo (`cobe`) + *StarBorder*: custo visual > informação | P2 |
| **Blog** | Leitura e categorias | 3 posts fictícios; *bookmark* não persiste; *share* inerte | **P0** (remover ou ligar a CMS) |
| **Contactos** | Formulário completo, mapa | Rota para `mailto:`; sem estado de "enviado" persistente | P1 |
| **Verificar Certificado** | Fluxo único e claro | Sem `aria-live` no resultado; erro genérico | P1 |
| **Login/Registo** | Estética cuidada | *Fullscreen* forçado, sem *forgot password*, sem *autocomplete*, `label` sem `htmlFor` | **P0** |
| **Modal candidatura** | Recolhe os dados certos | *mailto* obrigatório, sem notificação ao candidato, sem *focus trap*, classes sem CSS | **P0** |
| **Portal Aluno** | Boa primeira *viewport*, métricas reais | 13 itens na nav, zero estados de carregamento/erro, pesquisa falsa, relógio a 1 Hz | **P0** |
| **Portal Professor** | Grupos de nav claros | Ambiguidade "Avaliações" vs "Turma e avaliação"; sem estados de erro | P1 |
| **Portal Admin** | Métricas ligadas a dados reais | Falsos "0" durante carregamento, `Usuários` (pt-BR), ícones duplicados | **P0** |
| **Messaging/Chat** | `role="log"`, *typing*, anexos, emojis | Alturas em mobile com teclado, sem estado de erro de envio | P1 |

---

## 12. Plano de ação priorizado

### P0 — esta semana (baixo esforço, alto impacto)

1. **Definir os tokens em falta** em `src/index.css` (`--text-2xs`, `--color-gray-450`, `--color-slate-150`, opacidade de `accent`) e remover/substituir `neo-input`, `neo-button-gold`, `scrollbar-none`.
2. **Remover o splash obrigatório** (ou reduzi-lo a ≤400 ms, apenas `sessionStorage`-scoped e sem *replay* das animações do hero).
3. **Remover `requestImmersiveMode()` do login.**
4. **Estados de UI**: criar `Skeleton`, `InlineError` (com *retry*) e `EmptyState` e aplicá-los em Aluno, Admin, Professor, Cursos e Candidaturas.
5. **Subir o contraste**: trocar `text-neutral-400`/`text-slate-400` por ≥ 4,5:1 (`#64748B` = 4,76:1), remover `disableRules(['color-contrast'])` do E2E e adicionar *baseline* de contraste ao CI.
6. **Corrigir o funil de candidatura**: manter `mailto:` como opção *secundária* ("Enviar por e-mail"), não obrigatória; confirmar na própria UI; adicionar `role="dialog"` + `aria-modal` + `Esc` + *focus trap*.
7. **Adicionar "Esqueci-me da palavra-passe"** (o serviço já existe), `autoComplete` e `htmlFor` nos formulários; remover `focus:outline-none`.
8. **Remover ou etiquetar** conteúdo fictício (blog, formador, datas vencidas) e os números inventados em `CoursesPanel`.

### P1 — próximo ciclo (2–3 semanas)

9. **Router com URLs reais** (`/cursos/:slug`, `/aluno/...`, `/verificar`) + `document.title` por rota + `NotFound` + preservar destino no `ProtectedRoute`.
10. **Unificar os três *shells***: um `PortalShell` com a mesma sidebar, o mesmo item ativo, os mesmos ícones e o mesmo rodapé; `aria-current` em todos.
11. **Reduzir a arquitetura de informação do aluno** para 6–7 destinos primários + *bottom nav* mobile (Início, Aulas, Tarefas, Mensagens, Perfil).
12. **Tipografia**: escala de 5 degraus, mínimo 11 px (12 px em mobile); eliminar `uppercase` abaixo de 12 px.
13. **Fim das pesquisas falsas**: ligar a pesquisa global a um índice real ou retirá-la até existir.
14. **Consolidar a paleta**: eliminar os 296 + 114 *hardcodes* de `#A16207`/`#0B1629` a favor de `accent`/`ink-900`.
15. **`MotionConfig reducedMotion="user"`** e *timeline* do `StarBorder` só quando visível (`IntersectionObserver`).

### P2 — maturidade (1–2 meses)

16. **Quebrar os componentes "Deus"** em *containers* + vistas por aba; adotar *data fetching* com cache (`TanStack Query`) para eliminar os pedidos repetidos e dar `isLoading / isError` de graça.
17. **Design system documentado e testado**: uma página `/design-system` mostrando tokens, botões, inputs, cartões, estados — e *snapshot tests*.
18. **Conteúdo**: CMS ou tabelas para blog/formadores; política de privacidade e termos reais; secção de preços e pagamentos (Multicaixa, transferência).
19. **i18n**: decidir pt-PT de Angola e corrigir os 19 `Usuário` + 10 `senha`.
20. **PWA offline-first** para videoaulas e materiais (o público-alvo tem rede instável).
21. **Performance**: fontes `display=swap` + `preconnect`, `StarBorder` fora do *bundle* de entrada, sem *sourcemaps* em produção, relógio do aluno isolado num componente (ou removido).

---

## 13. Métricas para validar a melhoria

- **Contraste**: 0 violações `color-contrast` no `axe` (hoje desligado no CI).
- **Estados**: 100% das vistas com dados remotos têm *skeleton*, erro com *retry* e vazio com CTA.
- **Navegação**: todas as rotas principais têm URL própria, título próprio e funcionam no "Voltar" e após *reload*.
- **Performance**: LCP < 2,5 s (3G), TTI < 3 s, sem *splash*.
- **Formulários**: 100% dos `input` com `label` associado e `autoComplete` adequado; login completável só com teclado.
- **Consistência**: 1 token de navy, 1 de dourado, 1 sidebar, 1 escala tipográfica — medido por *lint* customizado (proibir `#A16207`/`#0B1629` fora de `index.css`).

---

## 14. Validação executada nesta análise

```text
npm install            → ok (378 pacotes)
npx tsc --noEmit       → 1 erro: App.tsx(179) '"demo"' não existe em PageId
npx eslint .           → 0 erros, 42 warnings
npx vitest run         → 7/7 testes a passar (4 ficheiros)
npx vite build         → ok em 6,6 s
  index            400,11 kB │ gzip 112,67 kB
  css              159,84 kB │ gzip  23,54 kB
  vendor-supabase  209,64 kB │ gzip  54,67 kB
  vendor-motion    136,61 kB │ gzip  45,23 kB
  vendor-gsap       70,51 kB │ gzip  27,85 kB
preview (vite)         → HTTP 200, <title> correto
```

*Limitação:* não foi possível correr *screenshots* automatizados (sem Chromium e com os CDN do Playwright bloqueados no ambiente). As conclusões visuais baseiam-se no código, nos tokens, no CSS compilado e na especificação em `design-system/`. A preview do build está disponível no servidor de preview desta sessão.

---

## 15. Síntese

A MultiPlus Academy não precisa de mais *features* nem de mais animações. Precisa de **acabamento**: estados de carregamento e erro, contraste, escala tipográfica, uma navegação com URLs, textura de produto real (sem *mailto* obrigatório, sem pesquisas falsas, sem datas vencidas) e uma única linguagem visual entre os três portais.

O `index.css` já contém 80% dos *tokens* certos e o `.ledger-*` já é um mini design system. O maior salto de qualidade disponível hoje é **tornar esse sistema obrigatório** e **pintar os estados que faltam** — não redesenhar tudo de novo.
