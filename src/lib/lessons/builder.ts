import { questionProblems, type QuizQuestion } from '../quiz/quiz';

/**
 * Contas e textos do construtor de aulas.
 *
 * O construtor passou a ser um ecrã único: a lista de aulas à esquerda, o
 * editor no meio e a pré-visualização ao lado. Para o ecrã não ter números
 * inventados no meio do JSX — e para poder ser testado sem browser — os
 * resumos e as etiquetas de data vivem aqui.
 */

export type LessonLike = { status?: string | null; quiz?: unknown };

export type LessonsSummary = {
  total: number;
  published: number;
  drafts: number;
  withQuiz: number;
};

export function lessonsSummary(lessons: LessonLike[]): LessonsSummary {
  let published = 0;
  let withQuiz = 0;

  for (const lesson of lessons) {
    if (lesson.status === 'PUBLISHED') published += 1;
    if (Array.isArray(lesson.quiz) && lesson.quiz.length > 0) withQuiz += 1;
  }

  return {
    total: lessons.length,
    published,
    drafts: lessons.length - published,
    withQuiz,
  };
}

/** «4 aulas · 3 publicadas · 1 em rascunho» */
export function summaryLabel(summary: LessonsSummary): string {
  if (summary.total === 0) return 'Sem aulas';

  const parts = [`${summary.total} ${summary.total === 1 ? 'aula' : 'aulas'}`];
  if (summary.published > 0) {
    parts.push(`${summary.published} ${summary.published === 1 ? 'publicada' : 'publicadas'}`);
  }
  if (summary.drafts > 0) {
    parts.push(`${summary.drafts} em rascunho`);
  }
  return parts.join(' · ');
}

/**
 * Perguntas que já dão para mostrar ao aluno. As incompletas ficam de fora da
 * pré-visualização — o construtor já as assinala com o problema em concreto.
 */
export function previewableQuestions(questions: QuizQuestion[]): QuizQuestion[] {
  return questions.filter((question) => questionProblems(question).length === 0);
}

/**
 * A parte do calendário de uma data ISO (`2026-02-03T10:00`, `…Z`, com ou sem
 * fuso). Um `<input type="datetime-local">` devolve hora local sem fuso; passar
 * isso por `new Date` e ler em UTC mudava o dia perto da meia-noite. Aqui lê-se
 * o texto, que é o que o professor escolheu.
 */
function dayKey(value?: string | null): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec((value ?? '').trim());
  if (!match) return null;
  return `${match[1]}-${match[2]}-${match[3]}`;
}

/** `2026-02-03T10:00:00Z` → `03/02/2026`, sem depender do fuso do browser. */
export function formatDay(value?: string | null): string | null {
  const key = dayKey(value);
  if (key) {
    const [year, month, day] = key.split('-');
    return `${day}/${month}/${year}`;
  }
  if (!value) return null;

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  const day = String(date.getUTCDate()).padStart(2, '0');
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${day}/${month}/${date.getUTCFullYear()}`;
}

export type AccessWindow = { label: string; invalid: boolean };

/** Como a janela de acesso se lê na pré-visualização. */
export function accessWindow(startsAt?: string | null, endsAt?: string | null): AccessWindow {
  const start = formatDay(startsAt);
  const end = formatDay(endsAt);

  if (!start && !end) return { label: 'Sem janela de acesso definida.', invalid: false };
  if (start && end) {
    // Compara-se o calendário escolhido, não instantes: `dayKey` está em ISO.
    const invalid = (dayKey(startsAt) ?? '') > (dayKey(endsAt) ?? '');
    return {
      label: invalid ? `Janela inválida: termina (${end}) antes de começar (${start}).` : `Acesso de ${start} a ${end}.`,
      invalid,
    };
  }
  if (start) return { label: `Acesso a partir de ${start}.`, invalid: false };
  return { label: `Acesso até ${end}.`, invalid: false };
}

/** Domínio do vídeo, para a pré-visualização não mostrar um URL enorme. */
export function videoHost(url?: string | null): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return parsed.hostname.replace(/^www\./, '');
  } catch {
    return null;
  }
}
