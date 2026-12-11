import { useMemo, useState } from 'react';
import {
  ArrowRight,
  CalendarDays,
  Check,
  GraduationCap,
  MessagesSquare,
  MonitorPlay,
  Users,
} from 'lucide-react';
import type { Course, PageId } from '../types';
import { ACADEMY_WHATSAPP } from '../services/supabase/applicationService';
import { usePublishedCourses } from '../hooks/usePublishedCourses';
import { CourseArt } from './public/CourseArt';
import { CourseDetailDialog } from './public/CourseDetailDialog';
import { Reveal } from './public/Reveal';
import SplashScreen from './ui/SplashScreen';

/**
 * Página inicial — marketplace de apresentação da academia.
 *
 * Objetivo único: levar quem chega pela publicidade a candidatar-se. Por isso a
 * página é curta e o botão de candidatura aparece quatro vezes, sempre no mesmo
 * sítio da narrativa: depois de cada argumento.
 *
 * Nada aqui é dado fixo de negócio. Os programas vêm de `courses`; os números
 * também (contagem de programas publicados e de turmas com vagas). Sem dados,
 * a página não inventa — mostra a academia e um caminho directo à secretaria.
 */

interface HomePanelProps {
  setCurrentPage: (page: PageId) => void;
  onOpenSignUp: () => void;
}

const WHATSAPP_SECRETARIA = `https://wa.me/${ACADEMY_WHATSAPP}?text=${encodeURIComponent(
  'Olá, gostaria de falar com a secretaria da MultiPlus Academy.',
)}`;

export default function HomePanel({ setCurrentPage, onOpenSignUp }: HomePanelProps) {
  const { courses, status } = usePublishedCourses();
  const [activeCourse, setActiveCourse] = useState<Course | null>(null);

  /**
   * Números são contagens do que existe, não literais. Alunos e turmas vêm das
   * tabelas académicas quando estiverem expostas ao público; até lá, o que não
   * se sabe não se mostra.
   */
  const stats = useMemo(() => {
    // Só contagens que o registo prova. "Com turmas abertas" saiu: ter duração
    // não significa ter vagas, e o front-end não pode inventar essa ligação.
    const withStart = courses.filter((course) => course.startDate).length;

    return [
      courses.length > 0 && {
        value: String(courses.length),
        label: courses.length === 1 ? 'programa' : 'programas',
      },
      withStart > 0 && { value: String(withStart), label: 'com data de início' },
      { value: 'Huambo', label: 'aulas presenciais e online' },
      { value: 'Online', label: 'ao vivo, com formador' },
    ].filter(Boolean) as Array<{ value: string; label: string }>;
  }, [courses]);

  const goToCatalog = () => {
    setCurrentPage('courses');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const apply = () => {
    setActiveCourse(null);
    onOpenSignUp();
  };

  if (status === 'loading') {
    return <SplashScreen label="A carregar a academia…" />;
  }

  const featured = courses[0];

  return (
    <div id="home-panel-root" className="overflow-x-hidden bg-cream-200">
      {/* ── Abertura ──────────────────────────────────────────────────────
          Um argumento, uma ação. O programa em destaque é a prova de que a
          academia está viva; se não houver, a promessa é a mesma, sem prova. */}
      <section className="relative overflow-hidden bg-ink-900 pb-16 pt-32 text-white sm:pb-20 sm:pt-36">
        {/* A única decoração da página: um livro aberto, muito apagado, a
            sangrar pela direita. Não compete com o texto. */}
        <CourseArt
          seed={0}
          className="pointer-events-none absolute -right-16 top-24 hidden h-[320px] w-[420px] opacity-[0.07] lg:block xl:-right-8"
        />

        <div className="relative mx-auto grid max-w-6xl gap-14 px-4 sm:px-6 lg:grid-cols-12 lg:gap-16 lg:px-8">
          <div className="lg:col-span-7">
            <p className="text-sm font-semibold text-gold-400">Huambo, Angola</p>

            <h1 className="mt-4 max-w-[19ch] text-balance font-serif text-4xl font-semibold leading-[1.04] tracking-[-0.02em] sm:text-5xl lg:text-[3.5rem]">
              Fale inglês com quem leva o inglês a sério.
            </h1>

            <p className="mt-6 max-w-[46ch] text-md leading-relaxed text-white/75 sm:text-lg">
              Turmas pequenas, formadores experientes e um certificado que se verifica.
              No Huambo ou online, ao vivo.
            </p>

            <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
              <button type="button" onClick={onOpenSignUp} className="mp-cta-gold">
                <GraduationCap size={18} aria-hidden="true" />
                Inscrever-me
              </button>
              <button type="button" onClick={goToCatalog} className="mp-cta-ghost">
                Ver programas
                <ArrowRight size={17} aria-hidden="true" />
              </button>
            </div>

            <p className="mt-5 text-sm text-white/70">
              Candidatura gratuita · resposta em até dois dias úteis
            </p>
          </div>

          {/* Ficha do destaque. Só campos que existem no registo. */}
          <aside className="lg:col-span-5" aria-label={featured ? `Destaque: ${featured.title}` : undefined}>
            {featured ? (
              <div className="rounded-2xl border border-white/12 bg-white/[0.045] p-6">
                <p className="text-sm font-semibold text-gold-400">Programa em destaque</p>

                <h2 className="mt-2 text-balance font-serif text-xl font-semibold leading-snug">
                  {featured.title}
                </h2>

                <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-5">
                  {featured.duration && (
                    <div>
                      <dt className="text-xs text-white/70">Duração</dt>
                      <dd className="mt-0.5 text-sm font-semibold">{featured.duration}</dd>
                    </div>
                  )}
                  {featured.startDate && (
                    <div>
                      <dt className="text-xs text-white/70">Início</dt>
                      <dd className="mt-0.5 text-sm font-semibold">{featured.startDate}</dd>
                    </div>
                  )}
                  {featured.schedule && (
                    <div className="col-span-2">
                      <dt className="text-xs text-white/70">Horário</dt>
                      <dd className="mt-0.5 text-sm font-semibold leading-snug">{featured.schedule}</dd>
                    </div>
                  )}
                </dl>

                <div className="mt-6 flex flex-wrap items-center gap-4 border-t border-white/12 pt-5">
                  <button
                    type="button"
                    onClick={() => setActiveCourse(featured)}
                    className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-white underline-offset-4 hover:underline"
                  >
                    Detalhes
                  </button>
                  <a
                    href={WHATSAPP_SECRETARIA}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-gold-400 underline-offset-4 hover:underline"
                  >
                    <MessagesSquare size={16} aria-hidden="true" />
                    Falar com a secretaria
                  </a>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-white/12 bg-white/[0.045] p-6">
                <p className="text-sm font-semibold text-gold-400">
                  {status === 'error' ? 'Programas indisponíveis' : 'Turmas em preparação'}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-white/70">
                  {status === 'error'
                    ? 'Não foi possível ler os programas agora. A secretaria responde enquanto a lista volta.'
                    : 'As próximas turmas estão a ser preparadas. Fale connosco e avisamos quando houver datas.'}
                </p>
                <a
                  href={WHATSAPP_SECRETARIA}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-5 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-gold-400 underline-offset-4 hover:underline"
                >
                  <MessagesSquare size={16} aria-hidden="true" />
                  Falar com a secretaria
                </a>
              </div>
            )}
          </aside>
        </div>
      </section>

      {/* ── Confiança ─────────────────────────────────────────────────────
          Três provas curtas, em texto que se lê de relance. Nada de métricas
          inventadas: o que é contagem vem da base de dados. */}
      <section className="border-b border-border bg-cream-100">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-x-6 gap-y-8 px-4 py-10 sm:px-6 md:grid-cols-4 lg:px-8">
          {stats.map((item) => (
            <div key={item.label}>
              <p className="font-serif text-2xl font-semibold leading-none tabular text-ink-900 sm:text-3xl">
                {item.value}
              </p>
              <p className="mt-2 text-sm leading-snug text-muted-strong">{item.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Como funciona ─────────────────────────────────────────────────
          A dúvida real de quem vê publicidade é "quanto tempo e quanto custa
          o processo". Três passos, sem prazos inventados. */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:px-8">
        <Reveal className="max-w-2xl"><header>
          <h2 className="text-balance font-serif text-3xl font-semibold leading-tight text-ink-900 sm:text-4xl">
            Do primeiro clique à primeira aula.
          </h2>
          </header>
        </Reveal>

        <Reveal className="mt-12">
          <ol className="grid gap-10 md:grid-cols-3 md:gap-12">
            {[
              {
                icon: <Users size={20} aria-hidden="true" />,
                title: 'Fale connosco',
                body: 'Diga-nos o que precisa. A secretaria responde em até dois dias úteis.',
              },
              {
                icon: <Check size={20} aria-hidden="true" />,
                title: 'Faça o nivelamento',
                body: 'Uma conversa curta define o nível certo e o programa indicado para si.',
              },
              {
                icon: <MonitorPlay size={20} aria-hidden="true" />,
                title: 'Comece as aulas',
                body: 'Presencial no Huambo ou online ao vivo, com o mesmo formador e o mesmo material.',
              },
            ].map((step) => (
              <li key={step.title} className="border-t border-ink-900/20 pt-6">
                <span className="text-accent">{step.icon}</span>
                <h3 className="mt-3 text-lg font-semibold text-ink-900">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-body/85">{step.body}</p>
              </li>
            ))}
          </ol>
        </Reveal>

        <Reveal className="mt-12 flex flex-wrap items-center gap-x-6 gap-y-3">
          <button type="button" onClick={onOpenSignUp} className="mp-cta-ink">
            Inscrever-me
            <ArrowRight size={16} aria-hidden="true" />
          </button>
          <a
            href={WHATSAPP_SECRETARIA}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center text-sm font-semibold text-ink-900 underline decoration-accent decoration-2 underline-offset-4 hover:text-accent"
          >
            Tenho uma dúvida
          </a>
        </Reveal>
      </section>

      {/* ── Programas ─────────────────────────────────────────────────────
          A lista vem inteira da base de dados. Sem registos, a secção não
          existe — em vez de mostrar um vazio a quem veio decidir-se. */}
      {courses.length > 0 && (
        <section className="border-y border-border bg-cream-100">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:px-8">
            <Reveal className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4"><header className="flex w-full flex-wrap items-end justify-between gap-x-8 gap-y-4">
              <div className="max-w-xl">
                <h2 className="text-balance font-serif text-3xl font-semibold leading-tight text-ink-900 sm:text-4xl">
                  Escolha o seu ponto de partida.
                </h2>
                <p className="mt-3 text-md leading-relaxed text-body/85">
                  Cada programa indica a duração, o horário e a data de início. Se nenhum
                  servir, a secretaria ajuda a escolher.
                </p>
              </div>

              <button
                type="button"
                onClick={goToCatalog}
                className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-ink-900 underline-offset-4 hover:underline"
              >
                Ver todos
                <ArrowRight size={15} aria-hidden="true" />
              </button>
              </header>
            </Reveal>

            <Reveal className="mt-10">
              <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {courses.slice(0, 3).map((course, index) => (
                  <li key={course.id}>
                    <article className="mp-tile flex h-full flex-col">
                      <CourseArt seed={index} className="h-36 w-full" />

                      <div className="flex flex-1 flex-col p-5">
                        <h3 className="text-balance text-lg font-semibold leading-snug text-ink-900">
                          {course.title}
                        </h3>

                        {course.summary && (
                          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-body/85">
                            {course.summary}
                          </p>
                        )}

                        {(course.duration || course.startDate) && (
                          <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-strong">
                            {course.duration && (
                              <span className="inline-flex items-center gap-1.5">
                                <CalendarDays size={14} aria-hidden="true" />
                                {course.duration}
                              </span>
                            )}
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
                            className="ml-auto inline-flex min-h-10 items-center gap-1.5 rounded-[10px] bg-ink-900 px-3.5 text-sm font-semibold text-white transition-colors duration-[--duration-fast] hover:bg-ink-800"
                          >
                            Inscrever-me
                          </button>
                        </div>
                      </div>
                    </article>
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>
        </section>
      )}

      {/* ── Fecho ─────────────────────────────────────────────────────────
          O navy volta e fecha a página, com a ação outra vez. É o último
          lugar onde alguém indeciso pode agir sem voltar a subir. */}
      <Reveal className="mp-closing-band mt-20"><section>
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-8 px-4 py-16 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <div>
            <h2 className="max-w-[22ch] text-balance font-serif text-3xl font-semibold leading-tight sm:text-4xl">
              A próxima turma tem lugar para si.
            </h2>
            <p className="mt-3 max-w-[48ch] text-md leading-relaxed text-white/70">
              Diz-nos o seu nível e a sua disponibilidade. A secretaria indica o programa
              certo e o horário que lhe serve.
            </p>
          </div>

          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row lg:flex-col xl:flex-row">
            <button type="button" onClick={onOpenSignUp} className="mp-cta-gold">
              <GraduationCap size={18} aria-hidden="true" />
              Inscrever-me
            </button>
            <a
              href={WHATSAPP_SECRETARIA}
              target="_blank"
              rel="noopener noreferrer"
              className="mp-cta-ghost"
            >
              <MessagesSquare size={17} aria-hidden="true" />
              Falar com a secretaria
            </a>
          </div>
        </div>
        </section>
      </Reveal>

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
