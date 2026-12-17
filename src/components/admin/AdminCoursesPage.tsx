import { useState } from 'react';
import { BookOpen, Pencil, Plus, Users } from 'lucide-react';
import { formatKz } from '../../lib/utils/currency';
import CourseEditorModal from '../course/CourseEditorModal';
import { COURSE_STATUS_LABEL, type AdminCourse, type CourseStatus } from './types';

interface Props {
  courses: AdminCourse[];
  onRefresh: () => Promise<void> | void;
}

/**
 * Catálogo de cursos.
 *
 * O preço passou a ser o que está na base de dados. Antes o portal substituía-o
 * por `'450.000 Kz'` e o horário por `'Terças e Quintas, 18h30'` para todos os
 * cursos — valores que não existem em coluna nenhuma e que qualquer ecrã futuro
 * mostraria como se fossem verdade.
 */
export default function AdminCoursesPage({ courses, onRefresh }: Props) {
  /** `null` fechado; `{}` a criar; `{ course }` a editar. */
  const [editor, setEditor] = useState<{ course?: AdminCourse } | null>(null);
  const published = courses.filter((course) => course.status === 'PUBLISHED').length;

  return (
    <div className="admin-ledger space-y-6 text-left">
      <section className="ledger-panel p-6 sm:p-8">
        <p className="ledger-eyebrow">Catálogo</p>
        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-serif text-2xl font-semibold text-ink-900 dark:text-white">
              Cursos e turmas
            </h1>
            <p className="mt-2 text-sm text-muted-strong">
              {courses.length
                ? `${published} publicado(s) de ${courses.length} registado(s).`
                : 'Ainda não há cursos registados.'}
            </p>
          </div>
          <button
            onClick={() => setEditor({})}
            className="ledger-primary inline-flex w-full items-center justify-center gap-2 sm:w-auto"
          >
            <Plus size={16} aria-hidden="true" />
            Novo curso
          </button>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {courses.map((course) => {
          const statusLabel = course.status
            ? COURSE_STATUS_LABEL[course.status as CourseStatus]
            : 'Sem estado';
          const publishedCourse = course.status === 'PUBLISHED';
          const price = formatKz(course.price);

          return (
            <article key={course.id} className="ledger-panel flex min-h-60 flex-col p-5">
              <div className="flex items-start justify-between gap-3">
                <span
                  className={`rounded-lg px-2 py-1 font-mono text-2xs font-bold ${
                    publishedCourse
                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                      : 'bg-cream-150 text-accent dark:bg-ink-800 dark:text-gold-400'
                  }`}
                >
                  {statusLabel}
                </span>
                <button
                  onClick={() => setEditor({ course })}
                  className="rounded-xl border border-cream-250 p-2 text-accent hover:border-accent dark:border-ink-750 dark:text-gold-400"
                  aria-label={`Editar ${course.title}`}
                >
                  <Pencil size={15} aria-hidden="true" />
                </button>
              </div>

              <h2 className="mt-5 font-serif text-lg font-semibold text-ink-900 dark:text-white">
                {course.title}
              </h2>
              <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-muted-strong">
                {course.description || 'Sem descrição escrita.'}
              </p>

              <div className="mt-auto flex items-center justify-between border-t border-cream-250 pt-4 font-mono text-xs text-muted-strong dark:border-ink-750">
                <span>{course.duration || 'Duração por definir'}</span>
                <span>{price ?? 'Preço por definir'}</span>
              </div>
              <p className="mt-2 inline-flex items-center gap-1 font-mono text-2xs text-muted-strong">
                <Users size={13} aria-hidden="true" />
                {course.teacherName ?? 'Sem professor atribuído'}
              </p>
            </article>
          );
        })}

        {!courses.length && (
          <div className="ledger-panel flex flex-col items-center gap-3 p-12 text-center md:col-span-2 xl:col-span-3">
            <BookOpen className="text-accent dark:text-gold-400" size={22} aria-hidden="true" />
            <p className="text-sm text-muted-strong">
              Nenhum curso registado. O primeiro abre o catálogo ao público.
            </p>
            <button
              onClick={() => setEditor({})}
              className="ledger-secondary inline-flex items-center gap-2"
            >
              <Plus size={15} aria-hidden="true" />
              Criar o primeiro curso
            </button>
          </div>
        )}
      </section>

      {editor && (
        <CourseEditorModal
          courseId={editor.course?.id}
          teacherId={editor.course?.teacherId ?? undefined}
          onClose={() => setEditor(null)}
          onSave={async () => {
            setEditor(null);
            await onRefresh();
          }}
        />
      )}
    </div>
  );
}
