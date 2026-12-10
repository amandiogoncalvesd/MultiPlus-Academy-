import { useEffect } from 'react';
import { CheckCircle2, MapPin, X } from 'lucide-react';
import type { Course } from '../../types';

/**
 * Detalhe do programa, em diálogo.
 *
 * Reutiliza o padrão de modal já usado no projeto: `<dialog>`-like com
 * `role="dialog"`, fecho por Escape e por clique no fundo. Só mostra as
 * secções que o registo preenche — a estrutura é a mesma quer venha da base
 * de dados ou de outro sítio.
 */

interface CourseDetailDialogProps {
  course: Course;
  onClose: () => void;
  onApply: () => void;
}

export function CourseDetailDialog({ course, onClose, onApply }: CourseDetailDialogProps) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  const facts = [
    course.duration && { label: 'Duração', value: course.duration },
    course.hours && { label: 'Carga horária', value: course.hours },
    course.startDate && { label: 'Início', value: course.startDate },
    course.schedule && { label: 'Horário', value: course.schedule },
    course.level && { label: 'Nível', value: course.level },
    course.category && { label: 'Área', value: course.category },
  ].filter(Boolean) as Array<{ label: string; value: string }>;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center overflow-y-auto p-0 sm:items-center sm:p-6"
      onClick={onClose}
    >
      <div className="fixed inset-0 bg-ink-950/55" aria-hidden="true" />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="course-detail-title"
        onClick={(event) => event.stopPropagation()}
        className="relative flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-[0_24px_64px_-24px_rgba(16,24,39,0.45)] sm:rounded-3xl"
      >
        <header className="flex items-start justify-between gap-4 border-b border-border px-6 py-5">
          <h2
            id="course-detail-title"
            className="text-balance text-2xl font-semibold leading-snug text-ink-900"
          >
            {course.title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar detalhes"
            className="-mr-1 -mt-1 rounded-full p-2 text-muted-strong transition-colors duration-[--duration-fast] hover:bg-cream-150 hover:text-ink-900"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-6 py-6">
          {course.summary && (
            <p className="text-base leading-relaxed text-body/90">{course.summary}</p>
          )}

          {facts.length > 0 && (
            <dl className="grid grid-cols-2 gap-4 rounded-xl bg-cream-200 p-4">
              {facts.map((fact) => (
                <div key={fact.label}>
                  <dt className="text-xs text-muted-strong">{fact.label}</dt>
                  <dd className="text-sm font-semibold text-ink-900">{fact.value}</dd>
                </div>
              ))}
            </dl>
          )}

          {course.modules.length > 0 && (
            <ol className="space-y-4">
              {course.modules.map((module) => (
                <li key={module.number} className="border-t border-border pt-3">
                  <p className="text-sm font-semibold text-accent">{module.number}</p>
                  <p className="text-base font-semibold text-ink-900">{module.title}</p>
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
          )}

          {course.targetAudience.length > 0 && (
            <ul className="flex flex-wrap gap-2">
              {course.targetAudience.map((audience) => (
                <li
                  key={audience}
                  className="rounded-[6px] border border-border bg-cream-150 px-2.5 py-1 text-sm text-body"
                >
                  {audience}
                </li>
              ))}
            </ul>
          )}

          {course.thumbnail && (
            <img
              src={course.thumbnail}
              alt=""
              loading="lazy"
              className="w-full rounded-xl object-cover"
            />
          )}
        </div>

        <footer className="flex flex-wrap gap-3 border-t border-border px-6 py-4">
          <button
            type="button"
            onClick={onApply}
            className="inline-flex min-h-11 items-center gap-2 rounded-[10px] bg-ink-900 px-4 text-sm font-semibold text-white transition-colors duration-[--duration-fast] hover:bg-ink-800"
          >
            Candidatar-me
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-11 items-center rounded-[10px] border border-border px-4 text-sm font-semibold text-ink-900 transition-colors duration-[--duration-fast] hover:bg-cream-150"
          >
            Fechar
          </button>
        </footer>
      </div>
    </div>
  );
}

/** Marcador do local, para quem quiser reutilizar o ícone fora do diálogo. */
export const CourseLocationIcon = MapPin;
