import { Award, BookOpen, ChevronRight, GraduationCap, Users } from 'lucide-react';
import { User } from '../../types';
import { buildAttention, buildMetrics, rankCoursesByEnrollment } from '../../lib/admin/overview';
import type { AdminCertificate, AdminCourse, AdminEnrollment } from './types';
import { Skeleton } from '../ui/States';

interface Props {
  users: User[];
  courses: AdminCourse[];
  enrollments: AdminEnrollment[];
  certificates: AdminCertificate[];
  onNavigate: (tab: string) => void;
  /** Enquanto os dados chegam, mostramos a forma do painel — não zeros. */
  loading?: boolean;
}

const metricIcon = {
  alunos: <GraduationCap size={18} aria-hidden="true" />,
  professores: <Users size={18} aria-hidden="true" />,
  cursos: <BookOpen size={18} aria-hidden="true" />,
  certificados: <Award size={18} aria-hidden="true" />,
};

export default function AdminOverview({
  users,
  courses,
  enrollments,
  certificates,
  onNavigate,
  loading = false,
}: Props) {
  const input = { users, courses, enrollments, certificates };
  const metrics = buildMetrics(input);
  const attention = buildAttention(input);
  const ranked = rankCoursesByEnrollment(input);

  if (loading) {
    return (
      <div className="space-y-6 text-left" aria-busy="true" aria-live="polite">
        <span className="sr-only">A carregar indicadores institucionais…</span>
        <Skeleton className="h-44 w-full rounded-[24px]" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="ledger-panel p-5">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="mt-4 h-7 w-14" />
              <Skeleton className="mt-2 h-3 w-20" />
            </div>
          ))}
        </div>
        <div className="grid gap-6 xl:grid-cols-[1.35fr_0.65fr]">
          <div className="ledger-panel space-y-4 p-5">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="flex items-center gap-4">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="ml-auto h-4 w-12" />
              </div>
            ))}
          </div>
          <div className="ledger-panel space-y-4 p-5">
            {Array.from({ length: 3 }).map((_, index) => (
              <Skeleton key={index} className="h-4 w-full" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 text-left">
      <section className="relative overflow-hidden rounded-[24px] bg-ink-900 p-6 text-white shadow-sm sm:p-8">
        <div className="pointer-events-none absolute right-0 top-0 h-48 w-48 rounded-full bg-accent/8 blur-[80px]" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="ledger-eyebrow text-gold-400">Visão geral</p>
            <h1 className="mt-3 max-w-2xl font-serif text-2xl font-semibold tracking-tight text-cream-100 sm:text-4xl">
              A instituição num relance.
            </h1>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-cream-100/65">
              Pessoas, turmas e credenciais. Cada número abre a página que o explica.
            </p>
          </div>
          <button
            onClick={() => onNavigate('cursos')}
            className="ledger-primary inline-flex items-center justify-center gap-2 rounded-xl"
          >
            <BookOpen size={16} aria-hidden="true" />
            Gerir cursos
          </button>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric) => (
          <button
            key={metric.id}
            onClick={() => onNavigate(metric.tab)}
            className="group ledger-panel p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-accent/30 hover:shadow-md"
          >
            <div className="flex items-start justify-between">
              <p className="text-2xs font-semibold text-muted-strong">{metric.label}</p>
              <span className="rounded-xl bg-cream-150 p-2.5 text-accent dark:bg-accent/15 dark:text-gold-400">
                {metricIcon[metric.id]}
              </span>
            </div>
            <p className="mt-4 font-serif text-2xl font-semibold text-ink-900 tabular dark:text-cream-100">
              {metric.value}
            </p>
            <p className="mt-1 text-sm text-muted-strong">{metric.detail}</p>
          </button>
        ))}
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.35fr_0.65fr]">
        <article className="ledger-panel">
          <header className="flex items-center justify-between border-b border-border p-5 dark:border-ink-800">
            <div>
              <p className="ledger-eyebrow">Cursos</p>
              <h2 className="mt-1 font-serif text-lg font-semibold text-ink-900 dark:text-cream-100">
                Turmas por matrículas activas
              </h2>
            </div>
            <button
              onClick={() => onNavigate('cursos')}
              className="rounded-lg p-2 text-accent hover:bg-accent/10"
              aria-label="Abrir cursos"
            >
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          </header>
          <div className="divide-y divide-border dark:divide-ink-800">
            {ranked.map(({ course, count }) => (
              <button
                key={course.id}
                onClick={() => onNavigate('cursos')}
                className="grid w-full grid-cols-[1fr_auto] gap-4 p-5 text-left hover:bg-cream-200/50 dark:hover:bg-ink-950"
              >
                <span>
                  <b className="block text-base text-ink-900 dark:text-cream-100">{course.title}</b>
                  <small className="mt-1 block font-mono text-xs text-muted-strong">
                    {course.status ?? 'Sem estado'} ·{' '}
                    {course.teacherName ?? 'Sem professor atribuído'}
                  </small>
                </span>
                <span className="self-center text-right">
                  <b className="block font-serif text-lg text-accent dark:text-gold-400">{count}</b>
                  <small className="text-xs text-muted-strong">activas</small>
                </span>
              </button>
            ))}
            {!ranked.length && (
              <p className="p-8 text-center text-base text-muted-strong">
                Ainda não há cursos. O primeiro abre o catálogo.
              </p>
            )}
          </div>
        </article>

        <aside className="ledger-panel bg-cream-200/50 p-5 dark:bg-ink-900">
          <p className="ledger-eyebrow">Por tratar</p>
          <h2 className="mt-1 font-serif text-lg font-semibold text-ink-900 dark:text-cream-100">
            O que pede decisão
          </h2>
          <div className="mt-5 space-y-3">
            {attention.length ? (
              attention.map((item) => (
                <button
                  key={item.id}
                  onClick={() => onNavigate(item.tab)}
                  className="flex w-full items-start gap-3 rounded-xl border border-cream-250 p-4 text-left transition-colors hover:border-accent/40 dark:border-ink-750"
                >
                  <span
                    aria-hidden="true"
                    className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${item.tone === 'red' ? 'bg-danger-600' : 'bg-accent dark:bg-gold-400'}`}
                  />
                  <span className="text-sm leading-relaxed text-ink-900 dark:text-cream-100">
                    {item.label}
                  </span>
                </button>
              ))
            ) : (
              <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
                Nada pendente. Cursos publicados, matrículas abertas e palavras-passe em dia.
              </p>
            )}
          </div>
        </aside>
      </section>
    </div>
  );
}
