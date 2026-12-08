import { useEffect, useMemo, useState } from 'react';
import { CalendarClock, CheckCircle2, Lock, PlayCircle, Video } from 'lucide-react';
import { User } from '../../types';
import { academicService } from '../../services/supabase/academicService';
import { isLessonActive } from '../../lib/academic/lessonAccess';
import { useVideoPlayer } from '../../hooks/useVideoPlayer';
import VideoPlayer from './VideoPlayer';

interface StudentLessonsPageProps {
  user: User | null;
  enrollments: any[];
  selectedCourseId: string;
  lessons: any[];
  completedLessons: string[];
  onCourseChange: (courseId: string) => Promise<void> | void;
  onRefresh: () => Promise<void> | void;
}

export default function StudentLessonsPage({
  user,
  enrollments,
  selectedCourseId,
  lessons,
  completedLessons,
  onCourseChange,
  onRefresh,
}: StudentLessonsPageProps) {
  const activeLessons = useMemo(() => lessons.filter((lesson) => isLessonActive(lesson)), [lessons]);
  const [selectedId, setSelectedId] = useState('');

  useEffect(() => {
    if (!activeLessons.some((lesson) => lesson.id === selectedId)) {
      setSelectedId(activeLessons[0]?.id || '');
    }
  }, [activeLessons, selectedId]);

  const selected = activeLessons.find((lesson) => lesson.id === selectedId) || null;
  const player = useVideoPlayer(user?.id, selectedCourseId, selected?.id);
  const isDone = selected ? completedLessons.includes(selected.id) : false;

  const complete = async () => {
    if (!user?.id || !selected?.id) return;
    await academicService.markLessonComplete(user.id, selectedCourseId, selected.id, !isDone);
    await onRefresh();
  };

  return (
    <div className="space-y-6 text-left">
      <section className="ledger-panel p-5 sm:p-7">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="ledger-eyebrow">Aulas</p>
            <h1 className="mt-1 font-serif text-2xl font-semibold text-ink-900 dark:text-cream-100">Aulas abertas agora</h1>
            <p className="mt-1 max-w-xl text-sm leading-relaxed text-muted-strong">
              O vídeo e a reunião só abrem dentro da janela definida pelo professor. O resto fica no calendário.
            </p>
          </div>
          <label className="text-sm font-semibold text-ink-900 dark:text-cream-100">
            Programa
            <select
              value={selectedCourseId}
              onChange={(event) => onCourseChange(event.target.value)}
              className="mt-1.5 block min-h-11 w-full min-w-56 rounded-lg border border-cream-250 bg-white px-3 text-sm dark:border-ink-750 dark:bg-ink-950 dark:text-cream-100"
            >
              {enrollments.length === 0 && <option value="">Sem programas ativos</option>}
              {enrollments.map((enrollment: any) => (
                <option key={enrollment.course_id} value={enrollment.course_id}>
                  {enrollment.course?.title || 'Programa'}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.5fr_0.8fr]">
        {selected ? (
          <div className="overflow-hidden rounded-2xl border border-cream-250 bg-ink-950 shadow-sm dark:border-ink-800">
            <div className="aspect-video">
              <VideoPlayer
                videoRef={player.videoRef}
                src={selected.video_url || ''}
                title={selected.titulo || selected.title || 'Aula'}
                isPlaying={player.isPlaying}
                setIsPlaying={player.setIsPlaying}
                currentSeconds={player.currentSeconds}
                setCurrentSeconds={player.setCurrentSeconds}
                playbackSpeed={player.playbackSpeed}
                onSpeedChange={player.changeSpeed}
                watermarkPosition={player.randomWatermark}
                watermarkText={`${user?.email || user?.firstName || 'Aluno'} · MultiPlus`}
                onTimeUpdate={player.setCurrentSeconds}
                onEnded={() => player.setIsPlaying(false)}
              />
            </div>
            <div className="bg-white p-5 dark:bg-ink-900">
              <h2 className="font-serif text-lg font-semibold text-ink-900 dark:text-cream-100">
                {selected.titulo || selected.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-strong">
                {selected.descricao || selected.description || 'Sem descrição disponível.'}
              </p>
              <button
                type="button"
                onClick={complete}
                aria-pressed={isDone}
                className={
                  isDone
                    ? 'ledger-secondary mt-5 inline-flex min-h-11 items-center gap-2'
                    : 'ledger-primary mt-5 inline-flex min-h-11 items-center gap-2'
                }
              >
                <CheckCircle2 size={16} aria-hidden="true" />
                {isDone ? 'Concluída — anular' : 'Marcar como concluída'}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex min-h-80 flex-col items-center justify-center rounded-2xl border border-dashed border-cream-250 bg-white p-8 text-center dark:border-ink-800 dark:bg-ink-900">
            <Video className="text-accent dark:text-gold-400" size={32} aria-hidden="true" />
            <h2 className="mt-4 font-serif text-lg font-semibold text-ink-900 dark:text-cream-100">
              Nenhuma aula aberta
            </h2>
            <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-strong">
              As aulas futuras aparecem no calendário com a data de abertura. As encerradas ficam no histórico.
            </p>
          </div>
        )}

        <aside className="ledger-panel p-5">
          <p className="ledger-eyebrow">Nesta janela</p>
          <ul className="mt-4 space-y-2">
            {activeLessons.map((lesson) => {
              const isCurrent = selected?.id === lesson.id;
              const done = completedLessons.includes(lesson.id);
              return (
                <li key={lesson.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(lesson.id)}
                    aria-current={isCurrent ? 'true' : undefined}
                    className={`w-full rounded-lg border p-3 text-left transition-colors ${
                      isCurrent
                        ? 'border-accent bg-accent/10 dark:border-gold-400 dark:bg-gold-400/10'
                        : 'border-cream-250 hover:border-accent/50 dark:border-ink-800'
                    }`}
                  >
                    <span className="flex items-start gap-2 text-sm font-semibold text-ink-900 dark:text-cream-100">
                      <PlayCircle size={16} className="mt-0.5 shrink-0 text-accent dark:text-gold-400" aria-hidden="true" />
                      {lesson.titulo || lesson.title}
                    </span>
                    <span className="mt-1 flex items-center gap-2 pl-6 text-2xs text-muted-strong">
                      {lesson.duracao || lesson.duration || 'Vídeo'}
                      {done && (
                        <span className="inline-flex items-center gap-1 font-semibold text-success-700">
                          <CheckCircle2 size={12} aria-hidden="true" /> concluída
                        </span>
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
            {activeLessons.length === 0 && (
              <li className="rounded-lg bg-cream-150 p-4 text-sm text-muted-strong dark:bg-ink-950">
                Nenhuma aula está aberta neste momento.
              </li>
            )}
          </ul>
        </aside>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-warning/30 bg-warning-soft p-5 dark:bg-warning/10">
          <span className="flex items-center gap-2 text-sm font-semibold text-warning">
            <Lock size={16} aria-hidden="true" /> Aulas futuras
          </span>
          <p className="mt-2 text-sm leading-relaxed text-body/85 dark:text-cream-200/80">
            Ficam no calendário com a data de abertura. Não é possível abrir vídeo nem reunião antes dessa hora.
          </p>
        </div>
        <div className="ledger-panel p-5">
          <span className="flex items-center gap-2 text-sm font-semibold text-ink-900 dark:text-cream-100">
            <CalendarClock size={16} className="text-accent dark:text-gold-400" aria-hidden="true" /> Histórico
          </span>
          <p className="mt-2 text-sm leading-relaxed text-muted-strong">
            Depois de terminar, a aula sai desta página e permanece no calendário como registo da turma.
          </p>
        </div>
      </section>
    </div>
  );
}
