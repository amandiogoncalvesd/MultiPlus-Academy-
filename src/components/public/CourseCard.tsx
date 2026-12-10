import { ArrowRight, Clock3, GraduationCap, MapPin } from 'lucide-react';
import type { Course } from '../../types';

/**
 * Cartão de programa, usado na página inicial e no catálogo.
 *
 * Só desenha o que existe no registo: não há texto de preenchimento nem
 * promessas fixas no componente. Um programa sem duração não mostra duração.
 */

interface CourseCardProps {
  course: Course;
  onOpen: () => void;
  onApply: () => void;
}

export function CourseCard({ course, onOpen, onApply }: CourseCardProps) {
  const facts = [
    course.duration && { icon: <Clock3 size={15} aria-hidden="true" />, text: course.duration },
    course.startDate && { icon: <ArrowRight size={15} aria-hidden="true" />, text: course.startDate },
    course.schedule && { icon: <MapPin size={15} aria-hidden="true" />, text: course.schedule },
  ].filter(Boolean) as Array<{ icon: React.ReactNode; text: string }>;

  return (
    <article className="mp-card flex h-full flex-col p-6">
      {course.title && (
        <h3 className="text-balance text-xl font-semibold leading-snug text-ink-900">
          {course.title}
        </h3>
      )}

      {course.summary && (
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-body/85">{course.summary}</p>
      )}

      {facts.length > 0 && (
        <ul className="mt-5 space-y-2">
          {facts.map((fact) => (
            <li key={fact.text} className="flex items-center gap-2 text-sm text-muted-strong">
              <span className="text-accent">{fact.icon}</span>
              {fact.text}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-auto flex flex-wrap items-center gap-2 pt-6">
        <button
          type="button"
          onClick={onApply}
          className="inline-flex min-h-11 items-center gap-2 rounded-[10px] bg-ink-900 px-4 text-sm font-semibold text-white transition-colors duration-[--duration-fast] hover:bg-ink-800"
        >
          <GraduationCap size={15} aria-hidden="true" />
          Candidatar-me
        </button>
        <button
          type="button"
          onClick={onOpen}
          className="inline-flex min-h-11 items-center gap-2 rounded-[10px] px-3 text-sm font-semibold text-ink-900 underline-offset-4 hover:underline"
        >
          Detalhes
        </button>
      </div>
    </article>
  );
}
