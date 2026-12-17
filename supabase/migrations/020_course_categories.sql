-- 020 — Categorias de curso como dados, não como três opções inventadas.
--
-- O formulário de criar curso tinha três categorias escritas no código
-- («Direito Corporativo», «Setor Extrativo», «Oratória Escrita») que não vinham
-- de lado nenhum e não existem na academia. Passam a ser uma tabela: qualquer
-- professor (ou administração) cria a sua, e fica disponível para todos.
--
-- Sem seed: começa vazia de propósito. Inventar categorias foi o problema; não
-- se resolve inventando outras.

create table if not exists public.course_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_by uuid references public.users(id) on delete set null,
  is_active boolean not null default true,
  created_at timestamp with time zone not null default now()
);

-- Duas categorias com o mesmo nome, escritas com maiúsculas diferentes, são a
-- mesma categoria: o índice é sobre o nome em minúsculas.
create unique index if not exists course_categories_name_unique
  on public.course_categories (lower(name));

alter table public.course_categories enable row level security;

-- Ler: toda a gente, autenticada ou não — a montra pública mostra a categoria.
drop policy if exists course_categories_read on public.course_categories;
create policy course_categories_read on public.course_categories
  for select using (true);

-- Criar: pessoal docente e administração.
drop policy if exists course_categories_create_staff on public.course_categories;
create policy course_categories_create_staff on public.course_categories
  for insert with check (get_user_role(auth.uid()) = any (array['PROFESSOR', 'ADMIN']));

-- Editar: quem a criou, ou a administração (renomear, desactivar).
drop policy if exists course_categories_update_owner_or_admin on public.course_categories;
create policy course_categories_update_owner_or_admin on public.course_categories
  for update using (
    created_by = auth.uid() or get_user_role(auth.uid()) = 'ADMIN'
  ) with check (
    created_by = auth.uid() or get_user_role(auth.uid()) = 'ADMIN'
  );

-- Apagar: só a administração. Uma categoria usada por cursos desaparece da
-- lista através de `is_active`, não por DELETE.
drop policy if exists course_categories_delete_admin on public.course_categories;
create policy course_categories_delete_admin on public.course_categories
  for delete using (get_user_role(auth.uid()) = 'ADMIN');

comment on table public.course_categories is
  'Categorias de curso partilhadas. Criadas por professores ou administração; visíveis para todos.';
