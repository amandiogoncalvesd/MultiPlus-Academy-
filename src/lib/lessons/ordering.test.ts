import { describe, expect, it } from 'vitest';
import { canMove, moveItem, moveLabel, reorderUpdates } from './ordering';

const aula = (n: number) => ({ id: `aula-${n}`, ordem: n, titulo: `Aula ${n}` });

describe('moveItem', () => {
  const items = ['a', 'b', 'c', 'd'];

  it('desce um item', () => {
    expect(moveItem(items, 1, 2)).toEqual(['a', 'c', 'b', 'd']);
  });

  it('sobe um item', () => {
    expect(moveItem(items, 2, 0)).toEqual(['c', 'a', 'b', 'd']);
  });

  it('não muda nada quando o destino é o mesmo lugar', () => {
    expect(moveItem(items, 1, 1)).toBe(items);
  });

  it('não inventa posições fora da lista', () => {
    expect(moveItem(items, -1, 2)).toBe(items);
    expect(moveItem(items, 0, 9)).toBe(items);
  });

  it('não altera a lista original', () => {
    const original = ['a', 'b', 'c'];
    moveItem(original, 0, 2);
    expect(original).toEqual(['a', 'b', 'c']);
  });
});

describe('reorderUpdates', () => {
  it('renumera de 1 a n e escreve só o que mudou', () => {
    const lessons = [aula(1), aula(2), aula(3)];
    const { items, updates } = reorderUpdates(lessons, 2, 0);

    expect(items.map((lesson) => lesson.id)).toEqual(['aula-3', 'aula-1', 'aula-2']);
    expect(items.map((lesson) => lesson.ordem)).toEqual([1, 2, 3]);

    // a aula 3 passou a 1; a 1 foi a 2; a 2 foi a 3 — as três mudaram
    expect(updates).toEqual([
      { id: 'aula-3', ordem: 1 },
      { id: 'aula-1', ordem: 2 },
      { id: 'aula-2', ordem: 3 },
    ]);
  });

  it('mover o último para o penúltimo mexe em duas linhas, não em todas', () => {
    const lessons = [aula(1), aula(2), aula(3), aula(4)];
    const { updates } = reorderUpdates(lessons, 3, 2);

    expect(updates).toEqual([
      { id: 'aula-4', ordem: 3 },
      { id: 'aula-3', ordem: 4 },
    ]);
  });

  it('sem mudança, não há escritas', () => {
    const { updates } = reorderUpdates([aula(1), aula(2)], 0, 0);
    expect(updates).toEqual([]);
  });

  it('corrige numeração antiga que não começava em 1', () => {
    const lessons = [
      { id: 'a', ordem: 0, titulo: 'A' },
      { id: 'b', ordem: 0, titulo: 'B' },
    ];
    const { items, updates } = reorderUpdates(lessons, 1, 0);

    expect(items.map((lesson) => lesson.ordem)).toEqual([1, 2]);
    expect(updates).toHaveLength(2);
  });
});

describe('canMove', () => {
  it('o primeiro não sobe e o último não desce', () => {
    expect(canMove(0, 'up', 3)).toBe(false);
    expect(canMove(2, 'down', 3)).toBe(false);
    expect(canMove(0, 'down', 3)).toBe(true);
    expect(canMove(2, 'up', 3)).toBe(true);
  });

  it('com uma só aula não há para onde mover', () => {
    expect(canMove(0, 'up', 1)).toBe(false);
    expect(canMove(0, 'down', 1)).toBe(false);
  });
});

describe('moveLabel', () => {
  it('diz de que aula se trata — «mover para cima» repetido não serve', () => {
    expect(moveLabel('Direito Fiscal', 'up')).toBe('Mover Direito Fiscal para cima');
    expect(moveLabel('', 'down')).toBe('Mover esta aula para baixo');
  });
});
