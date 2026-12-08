# Estado do projeto — verificado a 07/12/2026

Documento factual para evitar planear sobre suposições. Cada linha foi verificada
contra o código nesta data.

## O que está em execução

`src/` — SPA Vite + React 19, uma entrada (`index.html` → `src/main.tsx`), sem servidor
próprio. Dados e autenticação em Supabase.

## O que existe mas não é usado

| Pasta | Conteúdo | Estado |
|---|---|---|
| `apps/api` | Esqueleto NestJS + Prisma | Só ficheiros de configuração e schema; não é compilado nem servido |
| `packages/ui` | Componentes ShadCN | Não importado por `src/` |
| `packages/types`, `packages/utils`, `packages/config` | Tipos, formatadores, eslint/tailwind | Não importados por `src/` |
| `infra/terraform`, `infra/docker` | Plano GCP/Cloud Run | Não aplicado |
| `design-system/` | Especificações antigas | Referência histórica; os tokens reais vivem em `src/index.css` |

`package.json` não declara *workspaces*, portanto `apps/` e `packages/` nunca são
instalados nem verificados pelo CI.

## Dados

- Tabelas principais: `users`, `courses`, `enrollments`, `modules`, `lessons`,
  `materials`, `messages`, `notifications`, `certificates`, `student_progress`,
  `applications`, `institution_settings`.
- `courses` tem `title, slug, description, thumbnail, category, level, duration,
  teacher_id, status`. **Não existem** colunas de horário, carga horária, data de início,
  preço, modalidade nem currículo.
- Por isso `CoursesPanel` mostra apenas os campos que existem. Horário, data de início e
  carga horária do programa-âncora estão em `src/data.ts` (conteúdo institucional) e
  aparecem identificados como "Programa em destaque".

### Migração sugerida para o catálogo (próximo passo)

```sql
alter table public.courses
  add column if not exists modality text check (modality in ('Híbrido','Online','Presencial')),
  add column if not exists schedule text,
  add column if not exists hours text,
  add column if not exists start_date date,
  add column if not exists price_aoa numeric(12,2),
  add column if not exists syllabus jsonb default '[]'::jsonb;
```

Com estas colunas, `CoursesPanel` e `HomePanel` passam a ler tudo da base de dados sem
alterações de interface (os campos já são lidos por `mapRow`).

## Autenticação e perfis

- Supabase Auth + tabela `users` (`nome_completo`, `role`, `status`, `telefone`,
  `foto_perfil`) e `profiles` (`biografia`).
- Papéis: `ALUNO`, `PROFESSOR`, `ADMIN`. Escrita protegida por RLS e Edge Functions
  (`admin-users`, `admin-settings`).
- Recuperação de palavra-passe: `authService.recoverPassword` — ligada ao ecrã de entrada
  em dezembro de 2026.

## Candidaturas

- Formulário público → `applications` (`PENDING`).
- Painel administrativo → `AdminApplicationsPanel` (muda de estado, pré-preenche criação
  de conta).
- **Não há envio automático de e-mail ao candidato.** A Edge Function
  `notify-application` avisa a secretaria. Confirmação ao candidato é manual.
  Próximo passo: ampliar a função para enviar recibo ao candidato.

## Integrações de e-mail

`supabase/functions/notify-application` aceita `kind: 'contact' | 'application'` e usa
um provedor transacional (Resend) quando `RESEND_API_KEY` está configurada. Sem chave,
o cliente abre o e-mail do visitante como alternativa.

## Verificação

```text
tsc --noEmit     → 0 erros
eslint .         → 0 erros, 40 avisos (dependências de hooks em código legado)
vitest run       → 17 testes
vite build       → ok
```

## Dívida técnica conhecida (por ordem de impacto)

1. `AdminPortal.tsx` (774 linhas, 48 `useState`) e `InstructorPortal.tsx` (747 linhas)
   ainda concentram demasiado estado. Extrair para hooks por aba.
2. `ChatShell.tsx` (656 linhas) repete formulário, lista e janela num ficheiro.
3. `useStudentData` carrega tudo de uma vez; adotar TanStack Query daria
   `isLoading/isError` por recurso.
4. 40 avisos de ESLint `react-hooks/exhaustive-deps` em código legado.
5. Falta E2E com Playwright no CI para os fluxos novos (candidatura, entrada,
   verificação de certificado).
