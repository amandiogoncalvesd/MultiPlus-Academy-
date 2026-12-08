import { ReactNode, useEffect, useState } from 'react';
import { Award, BookOpen, CheckCircle2, Clock3, Loader2, TrendingUp } from 'lucide-react';
import { User } from '../../types';
import { academicService } from '../../services/supabase/academicService';

interface StudentProgressTabProps { currentUser: User | null; }

const courseProgress = (row: any) => Math.max(0, Math.min(100, Number(row.progress_percent || 0)));

export default function StudentProgressTab({ currentUser }: StudentProgressTabProps) {
  const [metrics, setMetrics] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!currentUser?.id) { setLoading(false); return; }
    academicService.getStudentProgressMetrics(currentUser.id).then(setMetrics).catch((error) => console.error('Progress metrics:', error)).finally(() => setLoading(false));
  }, [currentUser?.id]);

  const totals = metrics.reduce((acc, row) => ({ total: acc.total + Number(row.total_lessons || 0), complete: acc.complete + Number(row.completed_lessons || 0) }), { total: 0, complete: 0 });
  const progress = totals.total ? Math.round((totals.complete / totals.total) * 100) : 0;

  if (loading) {
    return (
      <div aria-busy="true" className="space-y-5">
        <div className="ledger-panel h-28 animate-pulse" />
        <div className="grid gap-4 lg:grid-cols-[0.8fr_1.2fr]">
          <div className="h-40 animate-pulse rounded-2xl bg-ink-900" />
          <div className="grid gap-3 sm:grid-cols-3">
            {[0, 1, 2].map((index) => (
              <div key={index} className="ledger-panel h-32 animate-pulse" />
            ))}
          </div>
        </div>
        <p className="text-center text-sm text-muted-strong">A carregar o seu progresso…</p>
      </div>
    );
  }

  return <div className="space-y-5 text-left">
    <section className="rounded-2xl border border-gray-150 bg-white p-5 shadow-sm dark:border-ink-800 dark:bg-ink-900 sm:p-6">
      <p className="ledger-eyebrow">Aprendizagem</p>
      <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-xl font-semibold text-ink-900 dark:text-cream-100">O seu progresso</h1>
          <p className="mt-1 text-sm text-muted-strong">Aulas concluídas e média dos questionários, por programa.</p>
        </div>
        <span className="w-fit rounded-lg bg-accent/10 px-3 py-1.5 text-2xs font-semibold text-accent dark:text-gold-400">
          Atualizado agora
        </span>
      </div>
    </section>

    <section className="grid gap-4 lg:grid-cols-[0.8fr_1.2fr]">
      <article className="rounded-2xl bg-ink-900 p-5 text-cream-100"><div className="flex items-center justify-between"><div><p className="text-2xs font-semibold text-gold-400">Conclusão global</p><p className="mt-2 font-serif text-3xl font-semibold">{progress}%</p><p className="mt-1 text-sm text-cream-100/80">{totals.complete} de {totals.total} aulas concluídas</p></div><div className="relative flex h-20 w-20 items-center justify-center rounded-full" style={{ background: `conic-gradient(#A16207 ${progress * 3.6}deg, rgba(255,255,255,.14) 0deg)` }} role="progressbar" aria-label="Progresso global" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}><span className="flex h-14 w-14 items-center justify-center rounded-full bg-ink-900 font-mono text-xs font-bold text-gold-400">{progress}%</span></div></div></article>
      <div className="grid gap-3 sm:grid-cols-3"><Metric icon={<CheckCircle2 size={17}/>} label="Aulas" value={`${totals.complete}/${totals.total}`} accent="text-accent dark:text-gold-400"/><Metric icon={<Clock3 size={17}/>} label="Horas de estudo" value={`${currentUser?.totalHoursLearned || 0} h`} accent="text-accent dark:text-gold-400"/><Metric icon={<Award size={17}/>} label="Programas" value={`${metrics.length}`} accent="text-success-700"/></div>
    </section>

    <section className="overflow-hidden rounded-2xl border border-gray-150 bg-white shadow-sm dark:border-ink-800 dark:bg-ink-900"><div className="flex items-center justify-between border-b border-gray-100 p-5 dark:border-ink-800"><div><p className="text-xs ledger-eyebrow">Visão por curso</p><h2 className="mt-1 font-serif text-lg font-semibold text-ink-900 dark:text-cream-100">Evolução de aprendizagem</h2></div><TrendingUp size={18} className="text-accent dark:text-gold-400" aria-hidden="true"/></div><ul className="divide-y divide-gray-100 dark:divide-ink-800">{metrics.map((row) => { const value=courseProgress(row); return <li key={row.course_id} className="p-4 sm:p-5"><div className="flex flex-col gap-3 sm:flex-row sm:items-center"><div className="min-w-0 flex-1"><div className="flex items-center justify-between gap-3"><h3 className="truncate text-sm font-semibold text-ink-900 dark:text-cream-100">{row.course_title || 'Curso'}</h3><span className="rounded-lg bg-accent/10 px-2 py-1 text-xs font-semibold tabular text-accent dark:text-gold-400">{value}%</span></div><p className="mt-1 text-xs text-muted-strong">{row.completed_lessons || 0} de {row.total_lessons || 0} aulas concluídas</p><div className="mt-3 h-2 overflow-hidden rounded-full bg-cream-200 dark:bg-ink-800" role="progressbar" aria-label={`Progresso no curso ${row.course_title || ''}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={value}><div className="h-full rounded-full bg-accent transition-[width] dark:bg-gold-400 duration-300" style={{ width: `${value}%` }}/></div></div><div className="shrink-0 rounded-xl bg-cream-200 px-3 py-2 text-xs dark:bg-ink-950"><span className="text-2xs text-muted-strong">Média dos questionários</span><p className="mt-1 font-semibold text-ink-900 dark:text-cream-100">{row.avg_quiz_score ? `${Math.round(row.avg_quiz_score)}%` : 'Sem notas'}</p></div></div></li>; })}{metrics.length === 0 && <li className="p-10 text-center text-sm text-muted-strong"><BookOpen className="mx-auto text-gold-600" /><p className="mt-3">O progresso aparecerá quando houver cursos e aulas registradas.</p></li>}</ul></section>
  </div>;
}

function Metric({ icon, label, value, accent }: { icon: ReactNode; label: string; value: string; accent: string }) {
  return (
    <article className="ledger-panel p-4">
      <span className={accent} aria-hidden="true">{icon}</span>
      <p className="mt-3 text-sm text-muted-strong">{label}</p>
      <p className="mt-1 font-serif text-xl font-semibold tabular text-ink-900 dark:text-cream-100">{value}</p>
    </article>
  );
}
