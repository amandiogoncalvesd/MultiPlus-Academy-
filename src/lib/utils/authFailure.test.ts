import { afterEach, describe, expect, it, vi } from 'vitest';
import { describeAuthFailure, slowProgressLabel } from './authFailure';

/**
 * O botão de entrar não pode ficar mudo. Cada falha tem uma frase própria e a
 * indicação se vale a pena repetir — é isso que este teste fixa.
 */

function setOnline(value: boolean) {
  Object.defineProperty(navigator, 'onLine', { value, configurable: true });
}

afterEach(() => setOnline(true));

describe('describeAuthFailure', () => {
  it('sem rede, diz isso antes de qualquer outra coisa', () => {
    setOnline(false);
    const failure = describeAuthFailure(new Error('Invalid login credentials'));
    expect(failure.kind).toBe('offline');
    expect(failure.message).toMatch(/Sem ligação à internet/);
    expect(failure.retryable).toBe(true);
  });

  it('tempo esgotado não se confunde com credenciais erradas', () => {
    const failure = describeAuthFailure(
      new Error('timeout: o servidor não respondeu em 20 segundos. A ligação pode estar muito lenta.'),
    );
    expect(failure.kind).toBe('timeout');
    expect(failure.message).toMatch(/20 segundos/);
    expect(failure.retryable).toBe(true);
  });

  it('credenciais erradas dizem o que fazer a seguir', () => {
    const failure = describeAuthFailure(new Error('Invalid login credentials'));
    expect(failure.kind).toBe('credentials');
    expect(failure.message).toMatch(/Recuperar acesso/);
    expect(failure.retryable).toBe(false);
  });

  it('excesso de tentativas pede para esperar', () => {
    const failure = describeAuthFailure({ status: 429, message: 'too many requests' });
    expect(failure.kind).toBe('rate-limit');
    expect(failure.retryable).toBe(false);
  });

  it('serviço em baixo é falha do servidor, não da pessoa', () => {
    const failure = describeAuthFailure({ status: 503, message: 'Service Unavailable' });
    expect(failure.kind).toBe('server');
    expect(failure.message).toMatch(/indisponível/);
  });

  it('e-mail por confirmar tem a sua própria frase', () => {
    const failure = describeAuthFailure(new Error('Email not confirmed'));
    expect(failure.kind).toBe('unconfirmed');
    expect(failure.message).toMatch(/spam/);
  });

  it('conta suspensa mostra a razão que veio da base', () => {
    const failure = describeAuthFailure(
      new Error('A sua conta está suspensa. Fale com a secretaria académica.'),
    );
    expect(failure.kind).toBe('suspended');
    expect(failure.message).toMatch(/secretaria/);
  });

  it('sessão expirada pede nova entrada', () => {
    const failure = describeAuthFailure(new Error('JWT expired'));
    expect(failure.kind).toBe('session');
  });

  it('falha de rede genérica não aparece em inglês', () => {
    const failure = describeAuthFailure(new Error('Failed to fetch'));
    expect(failure.kind).toBe('network');
    expect(failure.message).not.toMatch(/fetch/i);
  });

  it('uma mensagem desconhecida passa com um convite a tentar', () => {
    const failure = describeAuthFailure(new Error('Erro inesperado do fornecedor'));
    expect(failure.kind).toBe('unknown');
    expect(failure.retryable).toBe(true);
  });
});

describe('slowProgressLabel', () => {
  it('cala-se nos primeiros segundos', () => {
    expect(slowProgressLabel(0)).toBeNull();
    expect(slowProgressLabel(4)).toBeNull();
  });

  it('avisa aos 5 s e volta a avisar aos 12 s', () => {
    expect(slowProgressLabel(5)).toMatch(/lenta/);
    expect(slowProgressLabel(12)).toMatch(/muito lenta/);
  });
});
