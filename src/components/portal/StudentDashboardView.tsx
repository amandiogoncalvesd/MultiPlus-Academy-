import { Award, BookOpen, CalendarClock, CheckCircle2, Clock3, Flame, PlayCircle, TrendingUp } from 'lucide-react';

interface StudentDashboardViewProps {
  enrollments: any[];
  /** Enquanto os dados académicos chegam, o painel mostra a sua forma. */
  loading?: boolean;
  currentTime: Date;
  profileForm: { firstName: string; [key: string]: any };
  nextScheduledLesson: any;
  streakCount: number;
  completedLessons: string[];
  realLessons: any[];
  certificates: any[];
  currentLecture: any;
  selectedCourseTitle?: string;
  totalHoursLearned?: number;
  notifications?: any[];
  setActiveTab: (tab: any) => void;
  cardThemeClass: string;
  isHighContrast: boolean;
}

export default function StudentDashboardView({
  enrollments, loading = false, currentTime, profileForm, nextScheduledLesson, streakCount,
  completedLessons, realLessons, certificates, currentLecture,
  selectedCourseTitle, totalHoursLearned = 0, notifications = [], setActiveTab, cardThemeClass, isHighContrast
}: StudentDashboardViewProps) {
  if (loading) {
    return (
      <div className="space-y-6" aria-busy="true" aria-live="polite">
        <span className="sr-only">A carregar os seus dados académicos…</span>
        <div className="h-44 animate-pulse rounded-[24px] bg-ink-900/90 dark:bg-ink-800" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="ledger-panel space-y-3 p-5">
              <div className="mp-skeleton h-3 w-24" />
              <div className="mp-skeleton h-7 w-16" />
              <div className="mp-skeleton h-3 w-20" />
            </div>
          ))}
        </div>
        <div className="ledger-panel space-y-3 p-5">
          <div className="mp-skeleton h-4 w-40" />
          <div className="mp-skeleton h-3 w-full" />
          <div className="mp-skeleton h-3 w-2/3" />
        </div>
      </div>
    );
  }

  if (!enrollments.length) {
    return (
      <div className="mx-auto mt-8 max-w-md ledger-panel p-8 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-accent/10 text-accent">
          <BookOpen size={24} />
        </span>
        <div className="mt-5">
          <h2 className="font-serif text-xl font-semibold text-ink-900 dark:text-cream-100">Ainda não possui cursos ativos</h2>
          <p className="mt-2 text-base leading-relaxed text-muted-strong">
            Quando a administração ou o professor concluir a sua matrícula, os cursos e as aulas aparecerão aqui.
          </p>
        </div>
      </div>
    );
  }

  const total = realLessons.length;
  const completed = completedLessons.length;
  const progress = total ? Math.round((completed / total) * 100) : 0;
  const lessonTime = nextScheduledLesson?.access_starts_at || nextScheduledLesson?.scheduled_at;

  const metrics = [
    { label: 'Progresso', value: `${progress}%`, note: `${completed} de ${total} aulas`, icon: <TrendingUp size={17} className="text-success-700" aria-hidden="true" />, accent: 'bg-success-soft border-success/20' },
    { label: 'Horas de estudo', value: `${totalHoursLearned}h`, note: 'Vídeo já visionado', icon: <Clock3 size={17} className="text-accent dark:text-gold-400" aria-hidden="true" />, accent: 'bg-accent/10 border-accent/20' },
    { label: 'Dias seguidos', value: `${streakCount}`, note: 'Sequência de estudo', icon: <Flame size={17} className="text-warning" aria-hidden="true" />, accent: 'bg-warning-soft border-warning/20' },
    { label: 'Certificados', value: `${certificates.length}`, note: 'Credenciais emitidas', icon: <Award size={17} className="text-accent dark:text-gold-400" aria-hidden="true" />, accent: 'bg-cream-150 border-cream-250' },
  ];

  return (
    <div className="space-y-6 text-left">
      {/* Hero greeting */}
      <section className={`relative overflow-hidden rounded-[24px] p-6 sm:p-8 ${
        isHighContrast ? 'border-4 border-yellow-500 bg-black text-cream-100' : 'bg-ink-900 text-cream-100 shadow-sm'
      }`}>
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-accent/8 blur-[80px]" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="ledger-eyebrow">Meu espaço de aprendizagem</p>
            <h1 className="mt-3 font-serif text-2xl font-semibold sm:text-3xl">
              Olá, {profileForm.firstName || 'estudante'}.
            </h1>
            <p className="mt-2 max-w-xl text-base leading-relaxed text-cream-100/80">
              {selectedCourseTitle ? `Acompanhando ${selectedCourseTitle}.` : 'Acompanhe os seus cursos, aulas e progresso.'}
              O horário atual é {currentTime.toLocaleTimeString('pt-AO', { hour: '2-digit', minute: '2-digit' })}.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab(currentLecture ? 'courses' : 'calendar')}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-gold-400 px-5 text-sm font-semibold text-ink-900 transition-colors hover:bg-gold-200"
          >
            <PlayCircle size={16} aria-hidden="true" />
            {currentLecture ? 'Continuar aula' : 'Ver agenda'}
          </button>
        </div>
      </section>

      {/* Metrics grid */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((m) => (
          <article key={m.label} className={`ledger-panel p-5 ${cardThemeClass}`}>
            <div className="flex items-start justify-between">
              <div>
                <p className="ledger-eyebrow">{m.label}</p>
                <p className="mt-3 font-serif text-2xl font-semibold text-ink-900 dark:text-cream-100">{m.value}</p>
              </div>
              <span className={`rounded-xl border p-2 ${m.accent} dark:bg-ink-950 dark:border-ink-800`}>
                {m.icon}
              </span>
            </div>
            <p className="mt-2 text-sm text-muted-strong">{m.note}</p>
          </article>
        ))}
      </section>

      {/* Resume + Next appointment */}
      <section className="grid gap-6 lg:grid-cols-[1.4fr_0.8fr]">
        <article className={`ledger-panel p-6 ${cardThemeClass}`}>
          <div className="flex items-center justify-between border-b border-gray-150 pb-4 dark:border-ink-800">
            <div>
              <p className="ledger-eyebrow">Retomar aprendizagem</p>
              <h2 className="mt-1 font-serif text-lg font-semibold text-ink-900 dark:text-cream-100">
                {currentLecture?.title || 'Nenhuma aula disponível'}
              </h2>
            </div>
            {currentLecture && (
              <span className="rounded-md border border-success/25 bg-success-soft px-2 py-1 text-2xs font-semibold text-success-700">
                Disponível agora
              </span>
            )}
          </div>
          <p className="mt-4 text-base leading-relaxed text-muted-strong">
            {currentLecture?.description || 'Aulas futuras ficam no calendário até a janela de acesso começar.'}
          </p>
          <button
            type="button"
            onClick={() => setActiveTab(currentLecture ? 'courses' : 'calendar')}
            className="ledger-primary mt-5 inline-flex min-h-11 w-full items-center justify-center gap-2"
          >
            <PlayCircle size={15} aria-hidden="true" />
            {currentLecture ? 'Começar a aula' : 'Ver calendário'}
          </button>
        </article>

        <article className={`ledger-panel p-6 ${cardThemeClass}`}>
          <p className="ledger-eyebrow">Próximo compromisso</p>
          {nextScheduledLesson ? (
            <div className="mt-4">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/10 text-accent">
                <CalendarClock size={18} />
              </span>
              <h2 className="mt-3 font-serif text-lg font-semibold text-ink-900 dark:text-cream-100">
                {nextScheduledLesson.titulo || nextScheduledLesson.title}
              </h2>
              <p className="mt-2 text-base text-muted-strong">
                {lessonTime ? new Date(lessonTime).toLocaleString('pt-AO', { dateStyle: 'full', timeStyle: 'short' }) : 'Horário a confirmar'}
              </p>
              <button type="button" onClick={() => setActiveTab('calendar')} className="mt-4 min-h-9 text-sm font-semibold text-accent underline-offset-4 hover:underline dark:text-gold-400">
                Abrir calendário
              </button>
            </div>
          ) : (
            <div className="mt-4">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-cream-200 text-muted-strong dark:bg-ink-950">
                <CalendarClock size={18} />
              </span>
              <p className="mt-4 text-base leading-relaxed text-muted-strong">Nenhuma aula futura agendada.</p>
              <button type="button" onClick={() => setActiveTab('calendar')} className="mt-4 min-h-9 text-sm font-semibold text-accent underline-offset-4 hover:underline dark:text-gold-400">
                Ver histórico
              </button>
            </div>
          )}
        </article>
      </section>

      <section className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <article className={`ledger-panel p-6 ${cardThemeClass}`}>
          <div className="flex items-center justify-between">
            <div><p className="ledger-eyebrow">A seguir</p><h2 className="mt-2 font-serif text-lg font-semibold text-ink-900 dark:text-cream-100">Organize o estudo</h2></div>
            <button type="button" onClick={() => setActiveTab('tasks')} className="min-h-9 text-sm font-semibold text-accent underline-offset-4 hover:underline dark:text-gold-400">Ver tarefas</button>
          </div>
          <div className="mt-5 flex items-start gap-2 rounded-lg border border-cream-250 p-4 text-sm leading-relaxed text-body/85 dark:border-ink-750 dark:text-cream-200/85">
            <CheckCircle2 className="mt-0.5 shrink-0 text-accent dark:text-gold-400" size={16} aria-hidden="true" />
            Consulte as tarefas antes do prazo e retome as aulas abertas nesta janela.
          </div>
        </article>
        <article className={`ledger-panel p-6 ${cardThemeClass}`}>
          <div className="flex items-center justify-between"><div><p className="ledger-eyebrow">Atividade recente</p><h2 className="mt-2 font-serif text-lg font-semibold text-ink-900 dark:text-cream-100">Avisos recentes</h2></div><button type="button" onClick={() => setActiveTab('notifications')} className="min-h-9 text-sm font-semibold text-accent underline-offset-4 hover:underline dark:text-gold-400">Ver avisos</button></div>
          <ul className="mt-4 space-y-2">
            {notifications.slice(0, 3).map((notification) => (
              <li key={notification.id} className="flex gap-3 rounded-lg bg-cream-150 p-3 dark:bg-ink-950">
                <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${notification.read ? 'bg-cream-250 dark:bg-ink-750' : 'bg-accent'}`} aria-hidden="true" />
                <div>
                  <p className="text-sm text-ink-900 dark:text-cream-100">
                    {notification.read ? '' : <span className="sr-only">Não lido: </span>}
                    {notification.text}
                  </p>
                  <time dateTime={notification.created_at ?? undefined} className="mt-1 block text-2xs tabular text-muted-strong">
                    {notification.created_at ? new Date(notification.created_at).toLocaleString('pt-AO', { dateStyle: 'short', timeStyle: 'short' }) : 'Agora'}
                  </time>
                </div>
              </li>
            ))}
            {!notifications.length && (
              <li className="rounded-lg bg-cream-150 p-4 text-sm text-muted-strong dark:bg-ink-950">Nenhum aviso recente.</li>
            )}
          </ul>
        </article>
      </section>
    </div>
  );
}
