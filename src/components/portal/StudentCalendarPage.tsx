import { CalendarClock, Download, History, Lock, PlayCircle } from 'lucide-react';
import { getLessonAvailability } from '../../lib/academic/lessonAccess';
import { InstitutionalCalendarEvent } from '../../services/supabase/institutionalService';

interface StudentCalendarPageProps {
  timeline: any[];
  institutionalEvents: InstitutionalCalendarEvent[];
  onExport: () => void;
}

const formatDateTime = (value?: string | null) =>
  value ? new Date(value).toLocaleString('pt-AO', { dateStyle: 'medium', timeStyle: 'short' }) : null;

export default function StudentCalendarPage({ timeline, institutionalEvents, onExport }: StudentCalendarPageProps) {
  const groups = { UPCOMING: [] as any[], ACTIVE: [] as any[], ENDED: [] as any[], UNSCHEDULED: [] as any[] };
  timeline.forEach((item) => {
    const availability = getLessonAvailability(item.lesson);
    groups[availability].push(item.lesson);
  });

  const sections = [
    {
      title: 'A seguir',
      description: 'A abertura é automática à hora marcada.',
      lessons: groups.UPCOMING,
      icon: <Lock size={18} />,
      empty: 'Não há aulas futuras agendadas.',
      tone: 'bg-warning-soft text-warning',
    },
    {
      title: 'Abertas agora',
      description: 'Dentro da janela de acesso atual.',
      lessons: groups.ACTIVE,
      icon: <PlayCircle size={18} />,
      empty: 'Nenhuma aula está aberta neste momento.',
      tone: 'bg-success-soft text-success-700',
    },
    {
      title: 'Já realizadas',
      description: 'Preservadas como registo da turma.',
      lessons: groups.ENDED,
      icon: <History size={18} />,
      empty: 'Ainda não há aulas concluídas.',
      tone: 'bg-cream-150 text-muted-strong',
    },
  ];

  return (
    <div className="space-y-6 text-left">
      <section className="ledger-panel flex flex-col gap-4 p-5 sm:flex-row sm:items-end sm:justify-between sm:p-7">
        <div>
          <p className="ledger-eyebrow">Calendário</p>
          <h1 className="mt-1 font-serif text-2xl font-semibold text-ink-900 dark:text-cream-100">Agenda letiva</h1>
          <p className="mt-1 max-w-xl text-sm leading-relaxed text-muted-strong">
            Aulas futuras, disponíveis e já realizadas do seu percurso, mais os eventos da academia.
          </p>
        </div>
        <button type="button" onClick={onExport} className="ledger-secondary inline-flex min-h-11 items-center gap-2">
          <Download size={16} aria-hidden="true" />
          Exportar calendário
        </button>
      </section>

      <div className="grid gap-5 xl:grid-cols-3">
        {sections.map((section) => (
          <section key={section.title} className="ledger-panel p-5 sm:p-6">
            <div className="flex gap-3">
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${section.tone}`} aria-hidden="true">
                {section.icon}
              </span>
              <div>
                <h2 className="font-serif text-lg font-semibold text-ink-900 dark:text-cream-100">{section.title}</h2>
                <p className="mt-0.5 text-sm text-muted-strong">{section.description}</p>
              </div>
            </div>
            <ul className="mt-5 space-y-3">
              {section.lessons.map((lesson) => {
                const start = formatDateTime(lesson.access_starts_at || lesson.scheduled_at);
                return (
                  <li key={lesson.id} className="rounded-lg border border-cream-250 p-4 dark:border-ink-750">
                    <p className="text-2xs font-semibold text-accent dark:text-gold-400">{lesson.course?.title || 'Programa'}</p>
                    <h3 className="mt-1 text-sm font-semibold text-ink-900 dark:text-cream-100">{lesson.titulo || lesson.title}</h3>
                    <p className="mt-1.5 text-sm tabular text-muted-strong">
                      {start ?? 'Horário por definir'}
                      {lesson.access_ends_at
                        ? ` · encerra às ${new Date(lesson.access_ends_at).toLocaleTimeString('pt-AO', { hour: '2-digit', minute: '2-digit' })}`
                        : ''}
                    </p>
                  </li>
                );
              })}
              {section.lessons.length === 0 && (
                <li className="rounded-lg bg-cream-150 p-4 text-sm text-muted-strong dark:bg-ink-950">{section.empty}</li>
              )}
            </ul>
          </section>
        ))}
      </div>

      <section className="ledger-panel p-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="ledger-eyebrow">Academia</p>
            <h2 className="mt-1 font-serif text-lg font-semibold text-ink-900 dark:text-cream-100">Eventos institucionais</h2>
          </div>
          <CalendarClock size={19} className="text-accent dark:text-gold-400" aria-hidden="true" />
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {institutionalEvents.slice(0, 8).map((event) => (
            <article key={event.id} className="rounded-lg border border-cream-250 p-4 dark:border-ink-750">
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-sm font-semibold text-ink-900 dark:text-cream-100">{event.title}</h3>
                <span className="rounded bg-cream-150 px-1.5 py-0.5 text-2xs font-semibold text-muted-strong dark:bg-ink-800">
                  {event.event_type}
                </span>
              </div>
              <p className="mt-2 text-sm tabular text-muted-strong">
                {formatDateTime(event.starts_at)}
                {event.section ? ` · ${event.section.code}` : ''}
              </p>
              {event.description && (
                <p className="mt-2 text-sm leading-relaxed text-body/80 dark:text-cream-200/80">{event.description}</p>
              )}
            </article>
          ))}
          {institutionalEvents.length === 0 && (
            <p className="rounded-lg bg-cream-150 p-4 text-sm text-muted-strong dark:bg-ink-950 md:col-span-2">
              Sem eventos da academia para os seus programas.
            </p>
          )}
        </div>
      </section>

      <p className="flex items-start gap-2 rounded-xl border border-cream-250 bg-cream-100 p-4 text-sm leading-relaxed text-muted-strong dark:border-ink-800 dark:bg-ink-900">
        <CalendarClock size={16} className="mt-0.5 shrink-0 text-accent dark:text-gold-400" aria-hidden="true" />
        O ficheiro exportado para o seu calendário usa a hora de início e de fim reais de cada aula, quando definidas.
      </p>
    </div>
  );
}
