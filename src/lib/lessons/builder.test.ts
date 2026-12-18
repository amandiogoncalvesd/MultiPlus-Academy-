import { describe, expect, it } from 'vitest';
import {
  accessWindow,
  formatDay,
  lessonsSummary,
  previewableQuestions,
  summaryLabel,
  videoHost,
} from './builder';
import { emptyQuestion, type QuizQuestion } from '../quiz/quiz';

/**
 * Resumos e datas do construtor de aulas.
 *
 * O ecrã único mostra a contagem das aulas e a janela de acesso do aluno. Se
 * estas contas mentirem, o professor publica a pensar que está tudo publicado.
 */

function question(overrides: Partial<QuizQuestion> = {}): QuizQuestion {
  return {
    ...emptyQuestion(),
    question: 'Quem concede o bloco do Kwanza?',
    options: ['O BNA', 'A escola'],
    correctAnswer: 0,
    ...overrides,
  };
}

describe('lessonsSummary', () => {
  it('conta publicadas, rascunhos e aulas com quiz', () => {
    const summary = lessonsSummary([
      { status: 'PUBLISHED', quiz: [question()] },
      { status: 'DRAFT', quiz: [] },
      { status: 'PUBLISHED' },
      { status: null },
    ]);

    expect(summary).toEqual({ total: 4, published: 2, drafts: 2, withQuiz: 1 });
  });

  it('aguenta um curso vazio', () => {
    expect(lessonsSummary([])).toEqual({ total: 0, published: 0, drafts: 0, withQuiz: 0 });
  });
});

describe('summaryLabel', () => {
  it('escreve o resumo em português, com singular e plural', () => {
    expect(summaryLabel({ total: 1, published: 1, drafts: 0, withQuiz: 0 })).toBe('1 aula · 1 publicada');
    expect(summaryLabel({ total: 4, published: 3, drafts: 1, withQuiz: 2 })).toBe(
      '4 aulas · 3 publicadas · 1 em rascunho',
    );
  });

  it('não mostra «0 publicadas»', () => {
    expect(summaryLabel({ total: 2, published: 0, drafts: 2, withQuiz: 0 })).toBe('2 aulas · 2 em rascunho');
  });

  it('diz que não há aulas', () => {
    expect(summaryLabel({ total: 0, published: 0, drafts: 0, withQuiz: 0 })).toBe('Sem aulas');
  });
});

describe('previewableQuestions', () => {
  it('deixa de fora as perguntas por completar', () => {
    const complete = question();
    const semOpcoes = question({ options: ['', ''] });
    const semEnunciado = question({ question: '   ' });
    const respostaFora = question({ correctAnswer: 5 });

    expect(previewableQuestions([complete, semOpcoes, semEnunciado, respostaFora])).toEqual([complete]);
  });

  it('devolve lista vazia quando não há perguntas', () => {
    expect(previewableQuestions([])).toEqual([]);
  });
});

describe('formatDay', () => {
  it('formata em dd/mm/aaaa sem depender do fuso', () => {
    expect(formatDay('2026-02-03T10:00:00Z')).toBe('03/02/2026');
    expect(formatDay('2026-12-31T23:30:00Z')).toBe('31/12/2026');
  });

  it('lê a data do texto, sem trocar o dia por causa do fuso', () => {
    // Valor de `<input type="datetime-local">`: hora local sem fuso.
    expect(formatDay('2026-02-03T00:30')).toBe('03/02/2026');
    expect(formatDay('2026-12-31T23:30')).toBe('31/12/2026');
  });

  it('devolve null para datas ausentes ou inválidas', () => {
    expect(formatDay(null)).toBeNull();
    expect(formatDay('')).toBeNull();
    expect(formatDay('ontem')).toBeNull();
  });
});

describe('accessWindow', () => {
  it('lê a janela completa', () => {
    expect(accessWindow('2026-02-03T10:00:00Z', '2026-02-10T10:00:00Z')).toEqual({
      label: 'Acesso de 03/02/2026 a 10/02/2026.',
      invalid: false,
    });
  });

  it('admite só o início ou só o fim', () => {
    expect(accessWindow('2026-02-03T10:00:00Z', null).label).toBe('Acesso a partir de 03/02/2026.');
    expect(accessWindow(null, '2026-02-10T10:00:00Z').label).toBe('Acesso até 10/02/2026.');
  });

  it('assinala a janela invertida em vez de a esconder', () => {
    const window = accessWindow('2026-02-10T10:00:00Z', '2026-02-03T10:00:00Z');

    expect(window.invalid).toBe(true);
    expect(window.label).toContain('Janela inválida');
  });

  it('diz quando não há janela nenhuma', () => {
    expect(accessWindow(null, null)).toEqual({ label: 'Sem janela de acesso definida.', invalid: false });
  });
});

describe('videoHost', () => {
  it('devolve o domínio sem www', () => {
    expect(videoHost('https://www.youtube.com/watch?v=abc')).toBe('youtube.com');
  });

  it('recusa links inválidos ou que não sejam http(s)', () => {
    expect(videoHost('javascript:alert(1)')).toBeNull();
    expect(videoHost('não é um link')).toBeNull();
    expect(videoHost(null)).toBeNull();
  });
});
