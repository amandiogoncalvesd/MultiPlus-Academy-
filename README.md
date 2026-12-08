# MultiPlus Academy

Plataforma académica da **MultiPlus Academy** (Huambo, Angola): site institucional, candidaturas,
três painéis (aluno, professor, administração), certificados verificáveis e mensagens.

> Documentos de referência: [estado do projeto](docs/ESTADO-DO-PROJETO.md) ·
> [direção de design](docs/DESIGN-DIRECTION-2026-12.md) ·
> [análise UX/UI](docs/ANALISE-UX-UI-2026-12.md)

---

## Stack real

| Camada | Tecnologia |
|---|---|
| Interface | React 19 + TypeScript, Vite 6 |
| Estilo | Tailwind CSS 4 (CSS-first, tokens em `src/index.css`) |
| Dados e autenticação | Supabase (Postgres, RLS, Storage, Edge Functions) |
| Ícones | Lucide |
| Testes | Vitest + Testing Library (unitários), Playwright (E2E) |
| Deploy | Build estático (`dist/`) em Vercel ou qualquer CDN |

As pastas `apps/api`, `packages/*` e `infra/` são andaimes de um plano anterior
(NestJS/Prisma/Turborepo) e **não fazem parte do que está em execução**. Ver
[`docs/ESTADO-DO-PROJETO.md`](docs/ESTADO-DO-PROJETO.md).

---

## Como correr

```bash
npm install
cp .env.example .env.local     # preencher VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY
npm run dev                    # http://localhost:3000
```

Sem credenciais a aplicação arranca em modo leitura: o catálogo usa o conteúdo
institucional de `src/data.ts` e a autenticação avisa que está indisponível.

### Scripts

| Comando | Efeito |
|---|---|
| `npm run dev` | Servidor de desenvolvimento (0.0.0.0:3000) |
| `npm run build` | Build de produção em `dist/` |
| `npm run preview` | Servir o build |
| `npm run lint:types` | Verificação de tipos |
| `npm run lint` | ESLint |
| `npm run test` | Testes unitários |
| `npm run test:e2e` | Playwright (requer `npx playwright install`) |
| `npm run verify` | Migrações + tipos + lint + testes + build |

---

## Estrutura

```text
src/
├── App.tsx                  # composição + rotas
├── index.css                # tokens, tipografia, utilitários partilhados
├── lib/
│   ├── router.ts            # router mínimo com URLs reais
│   └── supabase/client.ts
├── components/
│   ├── ui/                  # primitivos: Button, Field, Modal, Badge, States
│   ├── auth/                # AuthProvider, AuthGuard, RoleGuard
│   ├── portal/              # painel do aluno (abas + shell)
│   ├── admin/               # painel administrativo
│   ├── instructor/          # painel do professor
│   └── messaging/           # chat
├── services/supabase/       # acesso a dados
└── hooks/
supabase/
├── migrations/              # esquema versionado + políticas RLS
└── functions/               # Edge Functions (e-mail, ficheiros, admin)
```

### Rotas

`/` · `/programas` · `/academia` · `/formadora` · `/blog` · `/contactos` ·
`/entrar` · `/verificar-certificado` · `/aluno` · `/professor` · `/admin` · `/mensagens`

A navegação usa a History API (`src/lib/router.ts`), por isso o botão voltar do
navegador e o recarregamento preservam o contexto. Em produção, o servidor deve
devolver `index.html` para qualquer rota (SPA fallback).

---

## Design system

Tokens e regras em [`docs/DESIGN-DIRECTION-2026-12.md`](docs/DESIGN-DIRECTION-2026-12.md).

- **Tipografia:** Fraunces (títulos e números), Manrope (interface), JetBrains Mono
  (apenas valores de dados). Mínimo de 12 px na interface e 14 px no corpo.
- **Cores:** tinta `#101827`, ouro `#A16207` (4,92:1 em branco), papel `#FBFAF7`.
  Ouro marca **uma** ação por ecrã.
- **Superfícies:** `.mp-card`, `.mp-eyebrow`, `.ledger-primary`, `.ledger-secondary`,
  `.ledger-input`, `.mp-table`.
- **Estados obrigatórios** para qualquer vista com dados remotos, nesta ordem:
  `Skeleton` → `ErrorState` (com nova tentativa) → `EmptyState` (com ação) → conteúdo.
  Componentes em `src/components/ui/States.tsx`.

---

## Acessibilidade

- Foco visível global (`:focus-visible`) em todos os controlos; `outline-none` sem
  substituto é proibido.
- Contraste mínimo AA no texto (os cinzas antigos de 2,5:1 foram substituídos).
- `prefers-reduced-motion` respeitado em CSS e em JS (`MotionConfig reducedMotion="user"`).
- Modais com `role="dialog"`, `aria-modal`, foco preso, `Esc` e devolução de foco.
- Formulários com `label` associado, `autocomplete` e erros anunciados junto ao campo.
- Imagens com `width`/`height`; ícones decorativos com `aria-hidden`.

---

## Licença

Uso privado da MultiPlus Academy. Todos os direitos reservados.
