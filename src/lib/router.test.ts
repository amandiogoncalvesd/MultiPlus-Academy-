import { afterEach, describe, expect, it } from 'vitest';
import { pageFromLocation, pathForPage, PAGE_TITLES } from './router';

/**
 * Recarregar em qualquer endereço tem de devolver a mesma página.
 *
 * O erro que o professor viu — «This page doesn't exist» ao recarregar
 * `/mensagens` — vinha de duas coisas: o servidor não devolvia o `index.html`
 * para caminhos fundos (resolvido em `vercel.json`) e este router não conhecia
 * `/mensagens`, que caía na página inicial.
 */

afterEach(() => {
  window.history.replaceState({}, '', '/');
});

function visitar(path: string) {
  window.history.replaceState({}, '', path);
}

describe('pageFromLocation', () => {
  it('reconhece as páginas do painel', () => {
    visitar('/aluno');
    expect(pageFromLocation()).toBe('student-dashboard');

    visitar('/professor');
    expect(pageFromLocation()).toBe('instructor-dashboard');

    visitar('/admin');
    expect(pageFromLocation()).toBe('admin-dashboard');

    visitar('/mensagens');
    expect(pageFromLocation()).toBe('messages');
  });

  it('tolera a barra final', () => {
    visitar('/mensagens/');
    expect(pageFromLocation()).toBe('messages');
  });

  it('não disfarça um endereço desconhecido de página inicial', () => {
    visitar('/painel-que-nao-existe');
    expect(pageFromLocation()).toBe('not-found');
    visitar('/404');
    expect(pageFromLocation()).toBe('not-found');
  });

  it('cada página tem um caminho e um título', () => {
    for (const page of Object.keys(PAGE_TITLES) as Array<keyof typeof PAGE_TITLES>) {
      expect(pathForPage(page)).toMatch(/^\//);
      expect(PAGE_TITLES[page].length).toBeGreaterThan(5);
    }
  });
});
