import { FormEvent, useEffect, useMemo, useState } from 'react';
import { BookOpenCheck, MessageSquareText, MessagesSquare } from 'lucide-react';
import {
  learningService,
  DiscussionThread,
  LearningOutcome,
  LearningSection,
  SectionSyllabus,
} from '../../services/supabase/learningService';
import { useToast } from '../ui/Toast';
import ThreadReplies from './ThreadReplies';
import { Field } from '../ui/Primitives';

interface Props {
  userId: string;
}

const SYLLABUS_SECTIONS = [
  ['Visão geral', 'overview'],
  ['Metodologia', 'learning_methodology'],
  ['Avaliação', 'assessment_policy'],
  ['Presença', 'attendance_policy'],
  ['Acessibilidade', 'accessibility_statement'],
] as const;

export default function StudentAcademicSpace({ userId }: Props) {
  const toast = useToast();
  const [sections, setSections] = useState<LearningSection[]>([]);
  const [sectionId, setSectionId] = useState('');
  const [syllabus, setSyllabus] = useState<SectionSyllabus | null>(null);
  const [outcomes, setOutcomes] = useState<LearningOutcome[]>([]);
  const [forums, setForums] = useState<any[]>([]);
  const [forumId, setForumId] = useState('');
  const [threads, setThreads] = useState<DiscussionThread[]>([]);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);

  const section = useMemo(() => sections.find((item) => item.id === sectionId), [sections, sectionId]);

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
    Promise.all([learningService.getSyllabus(sectionId), learningService.getForums(sectionId)])
      .then(([nextSyllabus, nextForums]) => {
        setSyllabus(nextSyllabus);
        setForums(nextForums);
        setForumId(nextForums[0]?.id || '');
        if (section?.course_id) {
          learningService.getOutcomes(section.course_id).then(setOutcomes).catch(() => undefined);
        }
      })
      .catch(() => toast.error('Não foi possível carregar o espaço da turma.'));
  }, [sectionId, section?.course_id, toast]);

  useEffect(() => {
    if (!forumId) {
      setThreads([]);
      return;
    }
    learningService.getThreads(forumId).then(setThreads).catch(() => setThreads([]));
  }, [forumId]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!forumId || title.trim().length < 3 || body.trim().length < 12) {
      toast.error('Dê um título e escreva pelo menos uma frase antes de publicar.');
      return;
    }
    setPosting(true);
    try {
      await learningService.createThread(forumId, userId, title.trim(), body.trim());
      setTitle('');
      setBody('');
      setThreads(await learningService.getThreads(forumId));
      toast.success('Tópico publicado na turma.');
    } catch (error: any) {
      toast.error(error?.message || 'Não foi possível publicar o tópico.');
    } finally {
      setPosting(false);
    }
  };

  return (
    <div className="space-y-5 text-left">
      <section className="ledger-panel p-5 sm:p-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="ledger-eyebrow">Turma</p>
            <h1 className="mt-1 font-serif text-2xl font-semibold text-ink-900 dark:text-cream-100">
              Programa, objetivos e fórum
            </h1>
            <p className="mt-1 max-w-xl text-sm leading-relaxed text-muted-strong">
              As regras da turma, o que vai aprender em cada unidade e as discussões abertas pelo professor.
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

      {loading && (
        <div className="ledger-panel flex items-center justify-center gap-3 p-12" aria-busy="true">
          <span className="text-sm text-muted-strong">A carregar a sua turma…</span>
        </div>
      )}

      {!loading && sections.length === 0 && (
        <div className="ledger-panel flex flex-col items-center p-12 text-center">
          <BookOpenCheck className="text-accent dark:text-gold-400" size={28} aria-hidden="true" />
          <h2 className="mt-3 font-serif text-lg font-semibold text-ink-900 dark:text-cream-100">Ainda sem turma</h2>
          <p className="mt-1 max-w-sm text-sm leading-relaxed text-muted-strong">
            Assim que a secretaria o matricular num programa, o plano e o fórum aparecem aqui.
          </p>
        </div>
      )}

      {!loading && sections.length > 0 && (
        <div className="grid gap-5 lg:grid-cols-2">
          <section className="ledger-panel p-5">
            <div className="flex items-center gap-2">
              <BookOpenCheck size={18} className="text-accent dark:text-gold-400" aria-hidden="true" />
              <h2 className="font-serif text-lg font-semibold text-ink-900 dark:text-cream-100">Plano da turma</h2>
            </div>

            {syllabus ? (
              <dl className="mt-4 space-y-4">
                {SYLLABUS_SECTIONS.map(([label, key]) => {
                  const value = syllabus[key];
                  if (!value) return null;
                  return (
                    <div key={key}>
                      <dt className="text-sm font-semibold text-ink-900 dark:text-cream-100">{label}</dt>
                      <dd className="m-0 mt-1 text-sm leading-relaxed text-body/85 dark:text-cream-200/85">{value}</dd>
                    </div>
                  );
                })}
              </dl>
            ) : (
              <p className="mt-4 rounded-lg bg-cream-150 p-4 text-sm text-muted-strong dark:bg-ink-950">
                O professor ainda não publicou o plano desta turma.
              </p>
            )}

            <h3 className="mt-6 font-serif text-base font-semibold text-ink-900 dark:text-cream-100">
              Objetivos de aprendizagem
            </h3>
            <ul className="mt-3 space-y-2">
              {outcomes.map((outcome) => (
                <li key={outcome.id} className="rounded-lg bg-cream-150 p-3 dark:bg-ink-800">
                  <p className="text-2xs font-semibold text-accent dark:text-gold-400">{outcome.code}</p>
                  <p className="mt-0.5 text-sm font-medium text-ink-900 dark:text-cream-100">{outcome.title}</p>
                </li>
              ))}
              {outcomes.length === 0 && (
                <li className="text-sm text-muted-strong">Ainda sem objetivos publicados para esta turma.</li>
              )}
            </ul>
          </section>

          <section className="ledger-panel p-5">
            <div className="flex items-center gap-2">
              <MessageSquareText size={18} className="text-accent dark:text-gold-400" aria-hidden="true" />
              <h2 className="font-serif text-lg font-semibold text-ink-900 dark:text-cream-100">Fórum da turma</h2>
            </div>

            <label className="mt-4 block text-sm font-semibold text-ink-900 dark:text-cream-100">
              Conversa
              <select
                value={forumId}
                onChange={(event) => setForumId(event.target.value)}
                className="ledger-input mt-1.5"
              >
                <option value="">Escolher fórum</option>
                {forums.map((forum) => (
                  <option key={forum.id} value={forum.id}>
                    {forum.title}
                  </option>
                ))}
              </select>
            </label>

            {forums.length > 0 ? (
              <form onSubmit={submit} className="mt-4 space-y-3">
                <Field label="Título da contribuição">
                  <input
                    required
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    className="ledger-input mt-1.5"
                    placeholder="Ex.: Dúvida sobre a cláusula de arbitragem"
                  />
                </Field>
                <Field label="Mensagem">
                  <textarea
                    required
                    rows={4}
                    value={body}
                    onChange={(event) => setBody(event.target.value)}
                    className="ledger-input mt-1.5 min-h-24 resize-y"
                    placeholder="Escreva com clareza e cite o material em causa."
                  />
                </Field>
                <button type="submit" disabled={posting} className="ledger-primary inline-flex min-h-11 items-center gap-2 disabled:opacity-60">
                  {posting ? 'A publicar…' : 'Publicar tópico'}
                </button>
              </form>
            ) : (
              <p className="mt-4 rounded-lg bg-cream-150 p-4 text-sm text-muted-strong dark:bg-ink-950">
                Esta turma ainda não tem fórum aberto.
              </p>
            )}

            <ul className="mt-6 space-y-3">
              {threads.map((thread) => (
                <li key={thread.id} className="rounded-lg border border-cream-250 p-4 dark:border-ink-750">
                  <p className="text-sm font-semibold text-ink-900 dark:text-cream-100">{thread.title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-body/85 dark:text-cream-200/85">{thread.body}</p>
                  <p className="mt-2 text-2xs text-muted-strong">
                    {thread.author?.nome_completo || 'Participante'} ·{' '}
                    {new Date(thread.created_at).toLocaleDateString('pt-AO', { dateStyle: 'medium' })}
                  </p>
                  <ThreadReplies thread={thread} userId={userId} />
                </li>
              ))}
              {threads.length === 0 && forumId && (
                <li className="flex items-start gap-2 rounded-lg bg-cream-150 p-4 text-sm text-muted-strong dark:bg-ink-950">
                  <MessagesSquare size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                  Ainda sem tópicos. Seja o primeiro a abrir a conversa.
                </li>
              )}
            </ul>
          </section>
        </div>
      )}
    </div>
  );
}
