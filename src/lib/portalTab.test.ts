import { afterEach, describe, expect, it } from 'vitest';
import { readTabParam, resolveTab, syncTabParam } from './portalTab';

/**
 * Recarregar o browser tem de devolver a pessoa ao mesmo ecrã do painel. O
 * separador vive no `?tab=` do endereço, e só entra se existir naquele painel.
 */

const TABS = ['dashboard', 'cursos', 'mensagens', 'conta'] as const;

afterEach(() => {
  window.history.replaceState({}, '', '/aluno');
});

describe('resolveTab', () => {
  it('usa o separador pedido quando é válido', () => {
    expect(resolveTab(TABS, 'cursos', 'dashboard')).toBe('cursos');
  });

  it('cai no inicial quando o pedido não existe naquele painel', () => {
    expect(resolveTab(TABS, 'auditoria', 'dashboard')).toBe('dashboard');
  });

  it('lê o endereço quando não há pedido explícito', () => {
    window.history.replaceState({}, '', '/aluno?tab=mensagens');
    expect(resolveTab(TABS, undefined, 'dashboard')).toBe('mensagens');
  });

  it('o pedido explícito ganha ao endereço', () => {
    window.history.replaceState({}, '', '/aluno?tab=mensagens');
    expect(resolveTab(TABS, 'conta', 'dashboard')).toBe('conta');
  });

  it('ignora parâmetros com aspecto de código', () => {
    window.history.replaceState({}, '', '/aluno?tab=%3Cscript%3E');
    expect(resolveTab(TABS, undefined, 'dashboard')).toBe('dashboard');
  });
});

describe('readTabParam', () => {
  it('devolve null quando não há parâmetro', () => {
    expect(readTabParam('')).toBeNull();
    expect(readTabParam('?outra=coisa')).toBeNull();
  });

  it('devolve o valor simples', () => {
    expect(readTabParam('?tab=cursos')).toBe('cursos');
  });
});

describe('syncTabParam', () => {
  it('escreve o separador no endereço sem recarregar', () => {
    window.history.replaceState({}, '', '/aluno');
    syncTabParam('mensagens', 'dashboard');
    expect(window.location.search).toBe('?tab=mensagens');
  });

  it('não escreve o separador inicial — o endereço fica limpo', () => {
    window.history.replaceState({}, '', '/aluno?tab=mensagens');
    syncTabParam('dashboard', 'dashboard');
    expect(window.location.search).toBe('');
  });

  it('preserva os outros parâmetros', () => {
    window.history.replaceState({}, '', '/aluno?filtro=2026');
    syncTabParam('cursos', 'dashboard');
    const params = new URLSearchParams(window.location.search);
    expect(params.get('filtro')).toBe('2026');
    expect(params.get('tab')).toBe('cursos');
  });
});
