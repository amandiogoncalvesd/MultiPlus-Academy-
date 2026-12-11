import { useMemo, useState } from 'react';
import { Search, SearchX, X } from 'lucide-react';
import type { Course, PageId } from '../types';
import { usePublishedCourses } from '../hooks/usePublishedCourses';
import { CourseArt } from './public/CourseArt';
import { CourseDetailDialog } from './public/CourseDetailDialog';
import { EmptyState, InlineError, SkeletonCards } from './ui/States';

/**
 * Catálogo de programas.
 *
 * A lista vem exclusivamente da base de dados. Não há catálogo de
 * preenchimento: quando não há programas publicados, a página diz isso mesmo
 * e aponta para a secretaria. Filtra por modalidade lida dos próprios
 * registos, em vez de uma lista fixa de opções.
 */

interface CoursesPanelProps {
  setCurrentPage: (page: PageId) => void;
  onOpenSignUp: () => void;
}

export default function CoursesPanel({ setCurrentPage, onOpenSignUp }: CoursesPanelProps) {
  const { courses, status, reload } = usePublishedCourses();
  const [query, setQuery] = useState('');
  const [modality, setModality] = useState('all');
  const [activeCourse, setActiveCourse] = useState<Course | null>(null);

  const modalities = useMemo(
    () => Array.from(new Set(courses.map((course) => course.modality).filter(Boolean))),
    [courses],
  );

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();

    return courses.filter((course) => {
      if (modality !== 'all' && course.modality !== modality) return false;

      if (!term) return true;

      const haystack = [course.title, course.summary, course.level, course.category]
        .join(' ')
        .toLowerCase();

      return haystack.includes(term);
    });
  }, [courses, modality, query]);

  const hasFilters = query.trim().length > 0 || modality !== 'all';

  return (
    <div id="courses-panel-root" className="min-h-[70vh] bg-cream-200 pb-20">
      <header className="border-b border-border bg-white">
        <div className="mx-auto max-w-6xl px-4 pb-8 pt-24 sm:px-6 lg:px-8 lg:pt-28">
          <h1 className="text-balance text-3xl font-semibold leading-tight text-ink-900 sm:text-4xl">
            Programas
          </h1>
        </div>
      </header>

      <div className="sticky top-16 z-40 border-b border-border bg-cream-200/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="relative w-full sm:max-w-sm">
            <label htmlFor="course-search" className="sr-only">
              Pesquisar programas
            </label>

            <Search
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-strong"
              aria-hidden="true"
            />

            <input
              id="course-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Pesquisar"
              className="ledger-input pl-10 pr-9"
            />

            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Limpar pesquisa"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1.5 text-muted-strong transition-colors duration-[--duration-fast] hover:bg-cream-150 hover:text-ink-900"
              >
                <X size={14} aria-hidden="true" />
              </button>
            )}
          </div>

          {modalities.length > 1 && (
            <div
              className="flex items-center gap-1.5 overflow-x-auto scrollbar-none"
              role="group"
              aria-label="Filtrar por modalidade"
            >
              {[{ id: 'all', label: 'Todos' }, ...modalities.map((item) => ({ id: item, label: item }))].map(
                (filter) => {
                  const active = modality === filter.id;

                  return (
                    <button
                      key={filter.id}
                      type="button"
                      onClick={() => setModality(filter.id)}
                      aria-pressed={active}
                      className={`min-h-10 whitespace-nowrap rounded-lg px-3.5 text-sm font-semibold transition-colors duration-[--duration-fast] ${
                        active
                          ? 'bg-ink-900 text-white'
                          : 'border border-border bg-white text-body hover:border-border-strong hover:text-ink-900'
                      }`}
                    >
                      {filter.label}
                    </button>
                  );
                },
              )}
            </div>
          )}
        </div>
      </div>

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        {status === 'error' && (
          <InlineError
            message="Não foi possível ler o catálogo. Tente novamente."
            onRetry={reload}
          />
        )}

        {status === 'loading' ? (
          <SkeletonCards count={3} />
        ) : status === 'empty' ? (
          <EmptyState
            title="Ainda não há programas publicados"
            description="Fale com a secretaria para saber as próximas turmas."
            action={
              <button
                type="button"
                onClick={() => setCurrentPage('contact')}
                className="inline-flex min-h-11 items-center rounded-[10px] border border-border bg-white px-4 text-sm font-semibold text-ink-900 transition-colors duration-[--duration-fast] hover:bg-cream-150"
              >
                Contactar
              </button>
            }
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<SearchX size={22} aria-hidden="true" />}
            title="Nenhum programa corresponde"
            action={
              hasFilters ? (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setModality('all');
                  }}
                  className="inline-flex min-h-11 items-center rounded-[10px] border border-border bg-white px-4 text-sm font-semibold text-ink-900 transition-colors duration-[--duration-fast] hover:bg-cream-150"
                >
                  Limpar filtros
                </button>
              ) : undefined
            }
          />
        ) : (
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((course, index) => (
              <li key={course.id}>
                <article className="mp-tile flex h-full flex-col">
                  <CourseArt seed={index} className="h-36 w-full" />

                  <div className="flex flex-1 flex-col p-5">
                    <h2 className="text-balance text-lg font-semibold leading-snug text-ink-900">
                      {course.title}
                    </h2>

                    {course.summary && (
                      <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-body/85">
                        {course.summary}
                      </p>
                    )}

                    {(course.duration || course.startDate) && (
                      <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-strong">
                        {course.duration && <span>{course.duration}</span>}
                        {course.startDate && <span>{course.startDate}</span>}
                      </p>
                    )}

                    <div className="mt-auto flex items-center gap-2 pt-5">
                      <button
                        type="button"
                        onClick={() => setActiveCourse(course)}
                        className="inline-flex min-h-10 items-center rounded-[10px] px-3 text-sm font-semibold text-ink-900 underline-offset-4 hover:underline"
                      >
                        Detalhes
                      </button>
                      <button
                        type="button"
                        onClick={onOpenSignUp}
                        className="ml-auto inline-flex min-h-10 items-center rounded-[10px] bg-ink-900 px-3.5 text-sm font-semibold text-white transition-colors duration-[--duration-fast] hover:bg-ink-800"
                      >
                        Inscrever-me
                      </button>
                    </div>
                  </div>
                </article>
              </li>
            ))}
          </ul>
        )}
      </main>

      {activeCourse && (
        <CourseDetailDialog
          course={activeCourse}
          onClose={() => setActiveCourse(null)}
          onApply={() => {
            setActiveCourse(null);
            onOpenSignUp();
          }}
        />
      )}
    </div>
  );
}
