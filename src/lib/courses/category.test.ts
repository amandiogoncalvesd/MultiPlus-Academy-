import { describe, expect, it } from 'vitest';
import { categoryKey, checkNewCategory, normalizeCategoryName, sortCategoryNames } from './category';

describe('normalizeCategoryName', () => {
  it('tira espaços a mais sem mexer no resto', () => {
    expect(normalizeCategoryName('  Inglês   jurídico ')).toBe('Inglês jurídico');
  });

  it('corta nomes absurdos no limite', () => {
    expect(normalizeCategoryName('a'.repeat(200))).toHaveLength(60);
  });
});

describe('categoryKey', () => {
  it('ignora maiúsculas e acentos', () => {
    expect(categoryKey('Inglês Jurídico')).toBe(categoryKey('ingles juridico'));
  });
});

describe('checkNewCategory', () => {
  it('aceita um nome novo', () => {
    expect(checkNewCategory('Conversação', [])).toEqual({ ok: true, name: 'Conversação' });
  });

  it('recusa vazio e nomes muito curtos', () => {
    expect(checkNewCategory('   ', [])).toEqual({ ok: false, error: 'Escreva o nome da categoria.' });
    expect(checkNewCategory('ab', [])).toEqual({
      ok: false,
      error: 'O nome da categoria é curto demais.',
    });
  });

  it('recusa o mesmo nome escrito de outra maneira', () => {
    expect(checkNewCategory('ingles juridico', ['Inglês Jurídico'])).toEqual({
      ok: false,
      error: 'Já existe uma categoria com esse nome.',
    });
  });
});

describe('sortCategoryNames', () => {
  it('ordena em português e não repete', () => {
    expect(sortCategoryNames(['Escrita', 'inglês', 'Conversação', 'Inglês'])).toEqual([
      'Conversação',
      'Escrita',
      'inglês',
    ]);
  });
});
