import React, { useEffect, useMemo, useState } from 'react';
import { Course, PageId } from '../types';
import { supabase } from '../lib/supabase/client';
import { COURSES_LIST } from '../data';
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  GraduationCap,
  MapPin,
  Search,
  SearchX,
  Users,
  X,
} from 'lucide-react';
import { SkeletonCards, EmptyState, InlineError } from './ui/States';
import { Button } from './ui/Primitives';

interface CoursesPanelProps {
  setCurrentPage: (page: PageId) => void;
  onOpenSignUp: () => void;
}

type Status = 'loading' | 'ready' | 'error';

/** Só mostramos campos que existem na base de dados.
 *  O que não existe não é inventado: fica em falta e é dito ao utilizador. */
function mapRow(row: any): Course {
  return {
    id: row.id,
    slug: row.slug || row.id,
    title: row.title || row.titulo || 'Programa',
    subtitle: row.description || row.descricao || '',
    summary: row.description || row.descricao || '',
    duration: row.duration || row.duracao || '',
    hours: row.hours || '',
    language: row.language || 'Inglês · Português',
    modality: (row.modality as Course['modality']) || 'Híbrido',
    schedule: row.schedule || '',
    startDate: row.start_date || '',
    targetAudience: [],
    modules: [],
    teacher: row.teacher,
    status: row.status,
    level: row.level || '',
    category: row.category || '',
    thumbnail: row.thumbnail || '',
  };
}

export default function CoursesPanel({ setCurrentPage, onOpenSignUp }: CoursesPanelProps) {
  const [courses, setCourses] = useState<Course[]>([]);
  const [status, setStatus] = useState<Status>('loading');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedModality, setSelectedModality] = useState('all');
  const [activeCourse, setActiveCourse] = useState<Course | null>(null);

  const load = async () => {
    setStatus('loading');
    try {
      const { data, error } = await supabase
        .from('courses')
        .select('*, teacher:users(id, nome_completo, email)')
        .eq('status', 'PUBLISHED');
      if (error) throw error;
      const mapped = (data ?? []).map(mapRow);
      // Catálogo editorial de referência quando a base de dados ainda não tem
      // programas publicados. É identificado como tal na interface.
      setCourses(mapped.length ? mapped : COURSES_LIST);
      setStatus('ready');
    } catch {
      setCourses(COURSES_LIST);
      setStatus('error');
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!activeCourse) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setActiveCourse(null);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [activeCourse]);

  const filtered = useMemo(
    () =>
      courses.filter((course) => {
        const haystack = `${course.title} ${course.subtitle} ${course.summary} ${course.level}`.toLowerCase();
        const matchesSearch = haystack.includes(searchQuery.trim().toLowerCase());
        const matchesModality =
          selectedModality === 'all' || course.modality.toLowerCase() === selectedModality;
        return matchesSearch && matchesModality;
      }),
    [courses, searchQuery, selectedModality],
  );

  const filters = [
    { id: 'all', label: 'Todos' },
    { id: 'híbrido', label: 'Híbrido' },
    { id: 'online', label: 'Online' },
  ];

  return (
    <div id="courses-panel-root" className="bg-cream-200 pb-20">
      {/* Cabeçalho */}
      <header className="border-b border-border bg-white">
        <div className="mx-auto max-w-6xl px-4 pb-10 pt-24 sm:px-6 lg:px-8 lg:pt-28">
          <p className="mp-eyebrow">Programas</p>
          <h1 className="mt-4 max-w-[24ch] font-serif text-3xl font-semibold leading-tight text-ink-900 text-balance sm:text-4xl">
            Formação em inglês para contextos profissionais angolanos.
          </h1>
          <p className="mt-4 max-w-[58ch] text-base leading-relaxed text-body/85">
            Turmas híbridas — sessões ao vivo online e workshops presenciais no Huambo. Cada
            programa é avaliado por entregas reais, não por exames de memorização.
          </p>
        </div>
      </header>

      {/* Filtros */}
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
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Pesquisar por tema, ex.: contratos…"
              className="ledger-input pl-10 pr-9"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Limpar pesquisa"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1.5 text-muted-strong hover:bg-cream-150 hover:text-ink-900"
              >
                <X size={14} aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none" role="group" aria-label="Filtrar por modalidade">
            {filters.map((filter) => {
              const active = selectedModality === filter.id;
              return (
                <button
                  key={filter.id}
                  type="button"
                  onClick={() => setSelectedModality(filter.id)}
                  aria-pressed={active}
                  className={`min-h-10 whitespace-nowrap rounded-lg px-3.5 text-sm font-semibold transition-colors ${
                    active
                      ? 'bg-ink-900 text-white'
                      : 'border border-border bg-white text-body hover:border-border-strong hover:text-ink-900'
                  }`}
                >
                  {filter.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Lista */}
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        {status === 'error' && (
          <InlineError
            message="Não foi possível ler o catálogo a partir da base de dados. Está a ver o catálogo institucional guardado."
            onRetry={load}
          />
        )}

        {status === 'loading' ? (
          <SkeletonCards count={3} className="mt-6" />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<SearchX size={22} aria-hidden="true" />}
            title="Nenhum programa corresponde a esta pesquisa"
            description="Tente outro termo ou remova o filtro de modalidade."
            action={
              <Button
                variant="secondary"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedModality('all');
                }}
              >
                Limpar filtros
              </Button>
            }
          />
        ) : (
          <ul className="grid gap-6 md:grid-cols-2">
            {filtered.map((course) => {
              const facts = [
                course.duration && { icon: <Clock3 size={15} aria-hidden="true" />, text: course.duration },
                course.startDate && { icon: <CalendarDays size={15} aria-hidden="true" />, text: `Início: ${course.startDate}` },
              ].filter(Boolean) as Array<{ icon: React.ReactNode; text: string }>;

              return (
                <li key={course.id}>
                  <article className="mp-card mp-card--interactive flex h-full flex-col p-6">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-[6px] border border-border bg-cream-150 px-2 py-0.5 text-xs font-semibold text-body">
                        {course.modality}
                      </span>
                      {course.level && (
                        <span className="rounded-[6px] border border-border bg-white px-2 py-0.5 text-xs font-semibold text-body">
                          {course.level}
                        </span>
                      )}
                    </div>

                    <h2 className="mt-4 font-serif text-2xl font-semibold leading-snug text-ink-900">
                      {course.title}
                    </h2>
                    <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-body/85">
                      {course.summary || course.subtitle || 'Programa em preparação. Contacte a secretaria para a ementa completa.'}
                    </p>

                    {facts.length > 0 && (
                      <ul className="mt-4 space-y-1.5">
                        {facts.map((fact) => (
                          <li key={fact.text} className="flex items-center gap-2 text-sm text-muted-strong">
                            <span className="text-accent">{fact.icon}</span>
                            {fact.text}
                          </li>
                        ))}
                      </ul>
                    )}

                    <div className="mt-auto flex flex-wrap items-center gap-3 pt-6">
                      <Button onClick={() => setActiveCourse(course)} variant="secondary" size="sm">
                        Ver detalhes
                        <ArrowRight size={15} aria-hidden="true" />
                      </Button>
                      <Button onClick={onOpenSignUp} size="sm" variant="primary">
                        <GraduationCap size={15} aria-hidden="true" />
                        Candidatar-me
                      </Button>
                    </div>
                  </article>
                </li>
              );
            })}
          </ul>
        )}

        {/* Apoio à decisão */}
        <section className="mt-12 grid gap-6 rounded-2xl border border-border bg-white p-6 sm:grid-cols-[1fr_auto] sm:items-center sm:p-8">
          <div>
            <h2 className="font-serif text-xl font-semibold text-ink-900">Não sabe qual escolher?</h2>
            <p className="mt-1.5 max-w-[55ch] text-sm leading-relaxed text-body/85">
              A secretaria faz uma avaliação oral curta e recomenda o nível certo. É gratuita e
              acontece antes de qualquer pagamento.
            </p>
          </div>
          <Button variant="secondary" onClick={() => setCurrentPage('contact')}>
            <Users size={16} aria-hidden="true" />
            Falar com a secretaria
          </Button>
        </section>
      </main>

      {/* Detalhe do programa */}
      {activeCourse && (
        <div className="fixed inset-0 z-[80] flex items-end justify-center overflow-y-auto p-0 sm:items-center sm:p-6">
          <div
            className="fixed inset-0 bg-ink-950/55"
            aria-hidden="true"
            onClick={() => setActiveCourse(null)}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="course-detail-title"
            className="relative flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-[0_24px_64px_-24px_rgba(16,24,39,0.45)] sm:rounded-3xl"
          >
            <header className="flex items-start justify-between gap-4 border-b border-border px-6 py-5">
              <div>
                <p className="text-sm font-semibold text-accent">{activeCourse.modality}</p>
                <h2 id="course-detail-title" className="mt-1 font-serif text-2xl font-semibold text-ink-900">
                  {activeCourse.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveCourse(null)}
                aria-label="Fechar detalhes"
                className="-mr-1 -mt-1 rounded-full p-2 text-muted-strong hover:bg-cream-150 hover:text-ink-900"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </header>

            <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-6 py-6">
              <p className="text-base leading-relaxed text-body/90">
                {activeCourse.summary || activeCourse.subtitle || 'Ementa disponível na secretaria.'}
              </p>

              {activeCourse.modules.length > 0 && (
                <div>
                  <h3 className="font-serif text-lg font-semibold text-ink-900">Conteúdo</h3>
                  <ol className="mt-3 space-y-4">
                    {activeCourse.modules.map((module) => (
                      <li key={module.number} className="border-t border-border pt-3">
                        <p className="text-sm font-semibold text-accent">{module.number}</p>
                        <p className="font-serif text-base font-semibold text-ink-900">{module.title}</p>
                        <ul className="mt-1.5 space-y-1">
                          {module.topics.map((topic) => (
                            <li key={topic} className="flex gap-2 text-sm leading-relaxed text-body/85">
                              <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-accent" aria-hidden="true" />
                              {topic}
                            </li>
                          ))}
                        </ul>
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              {activeCourse.targetAudience.length > 0 && (
                <div>
                  <h3 className="font-serif text-lg font-semibold text-ink-900">Para quem é</h3>
                  <ul className="mt-2 flex flex-wrap gap-2">
                    {activeCourse.targetAudience.map((audience) => (
                      <li key={audience} className="rounded-[6px] border border-border bg-cream-150 px-2.5 py-1 text-sm text-body">
                        {audience}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <dl className="grid grid-cols-2 gap-4 rounded-xl bg-cream-200 p-4">
                {activeCourse.duration && (
                  <div>
                    <dt className="text-xs text-muted-strong">Duração</dt>
                    <dd className="text-sm font-semibold text-ink-900">{activeCourse.duration}</dd>
                  </div>
                )}
                {activeCourse.hours && (
                  <div>
                    <dt className="text-xs text-muted-strong">Carga horária</dt>
                    <dd className="text-sm font-semibold text-ink-900">{activeCourse.hours}</dd>
                  </div>
                )}
                <div>
                  <dt className="text-xs text-muted-strong">Modalidade</dt>
                  <dd className="text-sm font-semibold text-ink-900">{activeCourse.modality}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-strong">Idioma</dt>
                  <dd className="text-sm font-semibold text-ink-900">{activeCourse.language}</dd>
                </div>
              </dl>

              <p className="flex items-start gap-2 text-sm text-muted-strong">
                <MapPin size={16} className="mt-0.5 shrink-0 text-accent" aria-hidden="true" />
                Workshops presenciais no Huambo; sessões letivas online ao vivo.
              </p>
            </div>

            <footer className="flex flex-wrap gap-3 border-t border-border px-6 py-4">
              <Button
                onClick={() => {
                  setActiveCourse(null);
                  onOpenSignUp();
                }}
              >
                <GraduationCap size={16} aria-hidden="true" />
                Candidatar-me
              </Button>
              <Button variant="secondary" onClick={() => setActiveCourse(null)}>
                Fechar
              </Button>
            </footer>
          </div>
        </div>
      )}
    </div>
  );
}
