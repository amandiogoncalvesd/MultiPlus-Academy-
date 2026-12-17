import { describe, expect, it } from 'vitest';
import { asQuiz, emptyQuestion, invalidQuestions, isCorrect, questionProblems, scoreQuiz } from './quiz';

const q = (question: string, options: string[], correctAnswer: number) => ({ question, options, correctAnswer });

describe('questionProblems', () => {
  it('aceita uma pergunta completa', () => {
    expect(questionProblems(q('Capital de Angola?', ['Luanda', 'Huambo'], 0))).toEqual([]);
  });

  it('exige enunciado', () => {
    expect(questionProblems(q('   ', ['Sim', 'Não'], 0))).toContain('empty-question');
  });

  it('exige duas opções', () => {
    expect(questionProblems(q('Pergunta', ['Só uma'], 0))).toContain('too-few-options');
  });

  it('não aceita opção em branco', () => {
    expect(questionProblems(q('Pergunta', ['Sim', '  '], 0))).toContain('empty-option');
  });

  it('a resposta certa tem de ser uma das opções', () => {
    expect(questionProblems(q('Pergunta', ['A', 'B'], 2))).toContain('answer-out-of-range');
    expect(questionProblems(q('Pergunta', ['A', 'B'], -1))).toContain('answer-out-of-range');
  });
});

describe('invalidQuestions', () => {
  it('devolve só as que não estão prontas, com o índice', () => {
    const questions = [
      q('Boa', ['A', 'B'], 1),
      q('', ['A', 'B'], 0),
      q('Boa também', ['A', 'B'], 0),
    ];
    expect(invalidQuestions(questions)).toEqual([{ index: 1, problems: ['empty-question'] }]);
  });

  it('um questionário vazio não tem perguntas inválidas', () => {
    expect(invalidQuestions([])).toEqual([]);
  });
});

describe('emptyQuestion', () => {
  it('nasce em branco — não com um enunciado inventado', () => {
    const question = emptyQuestion();
    expect(question.question).toBe('');
    expect(question.options).toEqual(['', '']);
    expect(questionProblems(question).length).toBeGreaterThan(0);
  });
});

describe('isCorrect e scoreQuiz', () => {
  const questions = [q('Um', ['A', 'B'], 0), q('Dois', ['A', 'B'], 1), q('Três', ['A', 'B'], 0)];

  it('acerta quando a escolha é a certa', () => {
    expect(isCorrect(questions[0], 0)).toBe(true);
    expect(isCorrect(questions[0], 1)).toBe(false);
    expect(isCorrect(questions[0], null)).toBe(false);
  });

  it('a casa só dá a aula por concluída com tudo certo', () => {
    expect(scoreQuiz(questions, [0, 1, 0])).toEqual({ correct: 3, total: 3, percent: 100, passed: true });
    expect(scoreQuiz(questions, [0, 0, 0])).toEqual({ correct: 2, total: 3, percent: 67, passed: false });
  });

  it('sem perguntas não há aprovação', () => {
    expect(scoreQuiz([], []).passed).toBe(false);
  });
});

describe('asQuiz', () => {
  it('aguenta o que vem da base de dados com campos a menos', () => {
    const raw = [{ question: 'A', options: ['x', 'y'], correctAnswer: 1 }, null, { question: 'B' }, 'lixo'];
    const parsed = asQuiz(raw);

    expect(parsed).toHaveLength(2);
    expect(parsed[1]).toEqual({ question: 'B', options: [], correctAnswer: -1 });
  });

  it('não rebenta com nada', () => {
    expect(asQuiz(null)).toEqual([]);
    expect(asQuiz(undefined)).toEqual([]);
    expect(asQuiz({})).toEqual([]);
  });
});
