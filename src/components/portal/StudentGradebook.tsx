import { useEffect, useMemo, useState } from 'react';
import { Award, CheckCircle2 } from 'lucide-react';
import {
  Assessment,
  GradeCategory,
  GradeEntry,
  LearningSection,
  RubricCriterion,
  learningService,
} from '../../services/supabase/learningService';
import { useToast } from '../ui/Toast';

interface GradeView {
  assessment: Assessment;
  entry?: GradeEntry;
  criteria: RubricCriterion[];
}

export default function StudentGradebook({ userId }: { userId: string }) {
  const toast = useToast();
  const [sections, setSections] = useState<LearningSection[]>([]);
  const [sectionId, setSectionId] = useState('');
  const [categories, setCategories] = useState<GradeCategory[]>([]);
  const [grades, setGrades] = useState<GradeView[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    learningService
      .getSections()
      .then((data) => {
        setSections(data);
        setSectionId(data[0]?.id || '');
      })
      .catch(() => toast.error('Não foi possível carregar as turmas.'))
      .finally(() => setLoading(false));
  }, [toast]);

  useEffect(() => {
    if (!sectionId) return;
    setLoading(true);
    Promise.all([learningService.getCategories(sectionId), learningService.getAssessments(sectionId)])
      .then(async ([nextCategories, assessments]) => {
        const views = await Promise.all(
          assessments.map(async (assessment) => {
            const [entries, rubric] = await Promise.all([
              learningService.getGrades(assessment.id),
              learningService.getAssessmentRubric(assessment.id),
            ]);
            return {
              assessment,
              entry: entries.find((entry) => entry.student_id === userId),
              criteria: rubric?.criteria || [],
            };
          }),
        );
        setCategories(nextCategories);
        setGrades(views.filter((view) => view.entry?.status === 'PUBLISHED'));
      })
      .catch(() => toast.error('Não foi possível carregar as notas publicadas.'))
      .finally(() => setLoading(false));
  }, [sectionId, userId, toast]);

  const summary = useMemo(() => {
    const categoryValues = categories.map((category) => {
      const views = grades.filter(
        (view) => view.assessment.grade_category_id === category.id && view.entry?.score != null,
      );
      const percent = views.length
        ? views.reduce(
            (sum, view) => sum + (Number(view.entry?.score || 0) / Number(view.assessment.points_possible)) * 100,
            0,
          ) / views.length
        : 0;
      return { ...category, percent };
    });
    const configuredWeight = categories.reduce((sum, item) => sum + Number(item.weight), 0);
    const final = configuredWeight
      ? categoryValues.reduce((sum, item) => sum + item.percent * (Number(item.weight) / configuredWeight), 0)
      : 0;
    return { categoryValues, final };
  }, [categories, grades]);

  return (
    <div className="space-y-5 text-left">
      <section className="ledger-panel p-5 sm:p-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="ledger-eyebrow">Avaliações</p>
            <h1 className="mt-1 font-serif text-2xl font-semibold text-ink-900 dark:text-cream-100">As suas notas</h1>
            <p className="mt-1 max-w-xl text-sm leading-relaxed text-muted-strong">
              Só aparecem avaliações publicadas pelo professor. Enquanto não houver publicação, nada é mostrado.
            </p>
          </div>
          <label className="text-sm font-semibold text-ink-900 dark:text-cream-100">
            Turma
            <select
              value={sectionId}
              onChange={(event) => setSectionId(event.target.value)}
              className="mt-1.5 block min-h-11 w-full min-w-56 rounded-lg border border-cream-250 bg-white px-3 text-sm dark:border-ink-750 dark:bg-ink-950 dark:text-cream-100"
            >
              {sections.length === 0 && <option value="">Sem turmas atribuídas</option>}
              {sections.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.code} — {item.name}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-[0.8fr_1.2fr]">
        <div className="rounded-2xl bg-ink-900 p-5 text-cream-100">
          <p className="text-sm font-medium text-gold-400">Média ponderada</p>
          <p className="mt-2 font-serif text-4xl font-semibold tabular">{summary.final.toFixed(1)}%</p>
          <p className="mt-2 text-sm text-cream-100/80">
            Calculada com os pesos definidos pelo professor para cada categoria.
          </p>
        </div>
        <div className="ledger-panel p-5">
          <h2 className="font-serif text-lg font-semibold text-ink-900 dark:text-cream-100">Por categoria</h2>
          <div className="mt-4 space-y-4">
            {summary.categoryValues.map((category) => (
              <div key={category.id}>
                <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                  <span className="font-medium text-ink-900 dark:text-cream-100">{category.name}</span>
                  <span className="tabular text-muted-strong">
                    {category.percent.toFixed(1)}% · peso {category.weight}%
                  </span>
                </div>
                <div
                  className="mt-1.5 h-2 overflow-hidden rounded-full bg-cream-250 dark:bg-ink-750"
                  role="progressbar"
                  aria-label={`Aproveitamento em ${category.name}`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(category.percent)}
                >
                  <div className="h-full rounded-full bg-accent dark:bg-gold-400" style={{ width: `${Math.min(category.percent, 100)}%` }} />
                </div>
              </div>
            ))}
            {!categories.length && (
              <p className="text-sm text-muted-strong">As categorias de avaliação ainda não foram publicadas.</p>
            )}
          </div>
        </div>
      </section>

      <section className="space-y-3">
        {loading ? (
          <div className="space-y-3" aria-busy="true">
            {[0, 1].map((index) => (
              <div key={index} className="ledger-panel h-28 animate-pulse" />
            ))}
            <p className="text-center text-sm text-muted-strong">A carregar as notas…</p>
          </div>
        ) : grades.length === 0 ? (
          <div className="flex flex-col items-center rounded-2xl border border-dashed border-cream-250 bg-cream-100 p-12 text-center dark:border-ink-750 dark:bg-ink-900">
            <Award className="mb-3 text-accent/50 dark:text-gold-400/50" size={26} aria-hidden="true" />
            <h2 className="font-serif text-lg font-semibold text-ink-900 dark:text-cream-100">Ainda sem notas</h2>
            <p className="mt-1 max-w-sm text-sm leading-relaxed text-muted-strong">
              As notas aparecem aqui depois de o professor corrigir e publicar cada avaliação.
            </p>
          </div>
        ) : (
          grades.map((view) => (
            <article key={view.assessment.id} className="ledger-panel p-5">
              <div className="flex flex-col justify-between gap-3 sm:flex-row">
                <div>
                  <p className="text-2xs font-semibold text-accent dark:text-gold-400">Avaliação publicada</p>
                  <h2 className="mt-1 font-serif text-lg font-semibold text-ink-900 dark:text-cream-100">
                    {view.assessment.title}
                  </h2>
                </div>
                <div className="w-fit rounded-lg bg-cream-150 px-3 py-2 text-center dark:bg-ink-800">
                  <p className="text-2xs text-muted-strong">Nota</p>
                  <p className="text-lg font-semibold tabular text-accent dark:text-gold-400">
                    {view.entry?.score ?? 0}/{view.assessment.points_possible}
                  </p>
                </div>
              </div>

              {view.criteria.length > 0 && (
                <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                  {view.criteria.map((criterion) => {
                    const score = Number((view.entry as any)?.rubric_scores?.[criterion.id]?.score || 0);
                    return (
                      <li key={criterion.id} className="rounded-lg border border-cream-250 p-3 dark:border-ink-750">
                        <div className="flex justify-between gap-2 text-sm">
                          <span className="font-medium text-ink-900 dark:text-cream-100">{criterion.description}</span>
                          <span className="tabular text-muted-strong">
                            {score}/{criterion.points_possible}
                          </span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}

              {view.entry?.feedback && (
                <div className="mt-4 flex items-start gap-2 rounded-lg bg-success-soft p-3 text-sm text-success-700 dark:bg-success/10">
                  <CheckCircle2 className="mt-0.5 shrink-0" size={16} aria-hidden="true" />
                  <p className="m-0 leading-relaxed">{view.entry.feedback}</p>
                </div>
              )}
            </article>
          ))
        )}
      </section>
    </div>
  );
}
