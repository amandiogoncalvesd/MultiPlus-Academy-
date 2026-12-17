/**
 * O questionário: um tipo, três usos (criar, responder, rever).
 *
 * O formato vivia escrito à mão em dois sítios — no construtor do professor
 * (`{ question, options, correctAnswer }`) e no `QuizArea` do aluno — e a regra
 * de correção dentro do componente. Aqui está o tipo e as contas, puras.
 */

export type QuizQuestion = {
  question: string;
  options: string[];
  correctAnswer: number;
};

/** O mesmo questionário pode chegar da base de dados com campos a menos. */
export function asQuiz(questions: unknown): QuizQuestion[] {
  if (!Array.isArray(questions)) return [];
  return questions
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
    .map((item) => ({
      question: typeof item.question === 'string' ? item.question : '',
      options: Array.isArray(item.options) ? item.options.map((option) => String(option)) : [],
      correctAnswer: Number(item.correctAnswer ?? -1),
    }));
}

export function emptyQuestion(): QuizQuestion {
  return { question: '', options: ['', ''], correctAnswer: 0 };
}

export type QuestionProblem = 'empty-question' | 'too-few-options' | 'empty-option' | 'answer-out-of-range';

export const PROBLEM_TEXT: Record<QuestionProblem, string> = {
  'empty-question': 'Escreva a pergunta.',
  'too-few-options': 'Uma pergunta precisa de pelo menos duas opções.',
  'empty-option': 'Há uma opção em branco.',
  'answer-out-of-range': 'Marque qual é a resposta certa.',
};

/** O que falta para uma pergunta poder ser publicada. Vazio = está boa. */
export function questionProblems(question: QuizQuestion): QuestionProblem[] {
  const problems: QuestionProblem[] = [];
  if (!question.question.trim()) problems.push('empty-question');
  if (question.options.length < 2) problems.push('too-few-options');
  if (question.options.some((option) => !option.trim())) problems.push('empty-option');
  if (
    !Number.isInteger(question.correctAnswer) ||
    question.correctAnswer < 0 ||
    question.correctAnswer >= question.options.length
  ) {
    problems.push('answer-out-of-range');
  }
  return problems;
}

/** Todas as perguntas prontas? Devolve as que não estão, por índice. */
export function invalidQuestions(questions: QuizQuestion[]): Array<{ index: number; problems: QuestionProblem[] }> {
  return questions
    .map((question, index) => ({ index, problems: questionProblems(question) }))
    .filter((entry) => entry.problems.length > 0);
}

export function isCorrect(question: QuizQuestion, chosen: number | null | undefined): boolean {
  return chosen !== null && chosen !== undefined && chosen === question.correctAnswer;
}

export type QuizScore = { correct: number; total: number; percent: number; passed: boolean };

/**
 * A nota do questionário. A casa exige tudo certo: uma aula conclui-se quando
 * todas as perguntas da mesma tentativa estão certas.
 */
export function scoreQuiz(questions: QuizQuestion[], answers: Array<number | null | undefined>): QuizScore {
  const total = questions.length;
  const correct = questions.reduce((sum, question, index) => sum + (isCorrect(question, answers[index]) ? 1 : 0), 0);
  const percent = total === 0 ? 0 : Math.round((correct / total) * 100);
  return { correct, total, percent, passed: total > 0 && correct === total };
}
