import { useState } from 'react';
import { ArrowRight, GraduationCap, MessagesSquare } from 'lucide-react';
import type { Course, PageId } from '../types';
import { ACADEMY_WHATSAPP } from '../services/supabase/applicationService';
import { usePublishedCourses } from '../hooks/usePublishedCourses';
import { CourseCard } from './public/CourseCard';
import { CourseDetailDialog } from './public/CourseDetailDialog';
import SplashScreen from './ui/SplashScreen';

/**
 * Página inicial.
 *
 * Não tem programas escritos no código: o destaque e a lista vêm da base de
 * dados (tabela `courses`, estado PUBLISHED). Sem programas publicados, a
 * página mostra o essencial da academia e um caminho para o catálogo — não
 * inventa conteúdo para preencher espaço.
 */

interface HomePanelProps {
  setCurrentPage: (page: PageId) => void;
  onOpenSignUp: () => void;
}

export default function HomePanel({ setCurrentPage, onOpenSignUp }: HomePanelProps) {
  const { courses, status } = usePublishedCourses();
  const [activeCourse, setActiveCourse] = useState<Course | null>(null);
  const [featured, ...rest] = courses;

  const goToCatalog = () => {
    setCurrentPage('courses');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const apply = () => {
    setActiveCourse(null);
    onOpenSignUp();
  };

  if (status === 'loading') {
    return (
      <div className="bg-cream-200">
        <SplashScreen label="A carregar programas…" />
        <span className="sr-only">A carregar programas</span>
      </div>
    );
  }

  return (
    <div id="home-panel-root" className="overflow-x-hidden bg-cream-200">
      {/* Abertura: o programa em destaque, tal como está na base de dados. */}
      <section className="bg-ink-900 pb-16 pt-28 text-white sm:pb-20 sm:pt-32">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          {featured ? (
            <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
              <div className="lg:col-span-7">
                <h1 className="max-w-[20ch] text-balance text-4xl font-semibold leading-[1.08] tracking-[-0.01em] sm:text-5xl">
                  {featured.title}
                </h1>
                {featured.summary && (
                  <p className="mt-6 max-w-[52ch] text-base leading-relaxed text-white/75">
                    {featured.summary}
                  </p>
                )}

                <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                  <button type="button" onClick={onOpenSignUp} className="mp-cta-gold">
                    <GraduationCap size={18} aria-hidden="true" />
                    Candidatar-me
                  </button>
                  <button type="button" onClick={goToCatalog} className="mp-cta-ghost" >
                    Ver todos os programas
                    <ArrowRight size={17} aria-hidden="true" />
                  </button>
                </div>
              </div>

              <aside className="lg:col-span-5 lg:pl-6" aria-label="Resumo do programa">
                <div className="rounded-2xl border border-white/12 bg-white/[0.04] p-6">
                  {featured.duration && (
                    <p className="text-sm font-semibold text-gold-400">{featured.duration}</p>
                  )}
                  <p className="mt-3 text-sm leading-relaxed text-white/70">
                    {[featured.hours, featured.schedule].filter(Boolean).join(' · ')}
                  </p>

                  <a
                    href={`https://wa.me/${ACADEMY_WHATSAPP}?text=${encodeURIComponent('Olá, gostaria de falar com a secretaria da MultiPlus Academy.')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-6 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-gold-400 underline-offset-4 hover:underline"
                  >
                    <MessagesSquare size={16} aria-hidden="true" />
                    Falar com a secretaria
                  </a>
                </div>
              </aside>
            </div>
          ) : (
            <div className="max-w-2xl">
              <h1 className="max-w-[20ch] text-balance text-4xl font-semibold leading-[1.08] tracking-[-0.01em] sm:text-5xl">
                Aprender inglês, com a secretaria por perto.
              </h1>
              <p className="mt-6 max-w-[46ch] text-base leading-relaxed text-white/75">
                {status === 'error'
                  ? 'Não foi possível ler os programas agora. A secretaria responde enquanto a lista volta.'
                  : 'As próximas turmas estão a ser preparadas. Fale connosco e avisamos quando houver datas.'}
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <a
                  href={`https://wa.me/${ACADEMY_WHATSAPP}?text=${encodeURIComponent('Olá, gostaria de saber as próximas turmas da MultiPlus Academy.')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mp-cta-gold"
                >
                  <MessagesSquare size={18} aria-hidden="true" />
                  Falar com a secretaria
                </a>
                <button type="button" onClick={goToCatalog} className="mp-cta-ghost">
                  Ver programas
                  <ArrowRight size={17} aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Restantes programas publicados. Nada mais. */}
      {rest.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
            <h2 className="text-2xl font-semibold text-ink-900">Outros programas</h2>
            <button
              type="button"
              onClick={goToCatalog}
              className="inline-flex min-h-9 items-center gap-1.5 text-sm font-semibold text-ink-900 underline-offset-4 hover:underline"
            >
              Ver todos
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          </div>

          <ul className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {rest.slice(0, 3).map((course) => (
              <li key={course.id}>
                <CourseCard
                  course={course}
                  onOpen={() => setActiveCourse(course)}
                  onApply={onOpenSignUp}
                />
              </li>
            ))}
          </ul>
        </section>
      )}

      {activeCourse && (
        <CourseDetailDialog
          course={activeCourse}
          onClose={() => setActiveCourse(null)}
          onApply={apply}
        />
      )}
    </div>
  );
}
