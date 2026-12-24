/**
 * Tradução de falhas de autenticação para frases que uma pessoa percebe.
 *
 * «Failed to fetch» não diz nada a quem está com internet fraca no Huambo, e
 * «Invalid login credentials» em inglês é o mesmo que nada. Cada caso tem uma
 * frase própria e a indicação se vale a pena tentar outra vez — sem isso, o
 * botão repete o mesmo erro e a pessoa não sabe o que mudar.
 */

export type AuthFailureKind =
  | 'offline'
  | 'timeout'
  | 'network'
  | 'credentials'
  | 'rate-limit'
  | 'server'
  | 'unconfirmed'
  | 'suspended'
  | 'session'
  | 'weak-password'
  | 'unknown';

export type AuthFailure = {
  kind: AuthFailureKind;
  message: string;
  /** Vale a pena carregar em «Tentar novamente» sem mudar nada. */
  retryable: boolean;
};

const OFFLINE: AuthFailure = {
  kind: 'offline',
  message: 'Sem ligação à internet. Ligue-se a uma rede e tente novamente.',
  retryable: true,
};

const TIMEOUT: AuthFailure = {
  kind: 'timeout',
  message:
    'O servidor não respondeu em 20 segundos. A ligação está lenta ou instável — tente novamente.',
  retryable: true,
};

const NETWORK: AuthFailure = {
  kind: 'network',
  message: 'Não foi possível alcançar o servidor. Verifique a internet e tente novamente.',
  retryable: true,
};

export function describeAuthFailure(error: unknown): AuthFailure {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return OFFLINE;
  }

  const status = (error as { status?: number } | null)?.status;
  const raw = (error as { message?: string } | null)?.message;
  const message = typeof raw === 'string' ? raw : '';

  if (status === 429 || /rate limit|too many requests|429/i.test(message)) {
    return {
      kind: 'rate-limit',
      message:
        'Demasiadas tentativas seguidas. Espere um minuto antes de tentar outra vez.',
      retryable: false,
    };
  }

  if (status === 521 || status === 522 || status === 523 || /timeout|tempo esgotado|20 segundos/i.test(message)) {
    return TIMEOUT;
  }

  if (status === 500 || status === 502 || status === 503 || status === 504) {
    return {
      kind: 'server',
      message:
        'O serviço de autenticação está indisponível neste momento. Tente novamente dentro de instantes.',
      retryable: true,
    };
  }

  if (/invalid login|invalid credentials|credenciais|senha inválida|password.*incorret/i.test(message)) {
    return {
      kind: 'credentials',
      message:
        'E-mail ou palavra-passe incorretos. Se não se lembrar da palavra-passe, use «Recuperar acesso».',
      retryable: false,
    };
  }

  if (/email not confirmed|not confirmed|confirme o e-mail/i.test(message)) {
    return {
      kind: 'unconfirmed',
      message:
        'Esta conta ainda não confirmou o e-mail. Verifique a caixa de entrada (e o spam) pelo link de confirmação.',
      retryable: false,
    };
  }

  if (/suspens|bloquead|encerrad/i.test(message)) {
    return {
      kind: 'suspended',
      message:
        message ||
        'Esta conta está suspensa. Fale com a secretaria académica para a reactivar.',
      retryable: false,
    };
  }

  if (/jwt|session|sessão expirou|refresh token/i.test(message)) {
    return {
      kind: 'session',
      message: 'A sessão expirou. Volte a entrar para continuar.',
      retryable: true,
    };
  }

  if (/weak|password should be|palavra-passe fraca|at least/i.test(message)) {
    return {
      kind: 'weak-password',
      message: 'A palavra-passe não cumpre os requisitos mínimos (pelo menos 8 caracteres).',
      retryable: false,
    };
  }

  if (/fetch|network|networkerror|failed to fetch|load failed/i.test(message)) {
    return NETWORK;
  }

  return {
    kind: 'unknown',
    message: message || 'Não foi possível concluir o pedido. Tente novamente.',
    retryable: true,
  };
}

/**
 * Texto de progresso enquanto o pedido está a decorrer.
 *
 * A pessoa não deve olhar para um botão parado: aos poucos segundos o ecrã diz
 * que está lento e quanto já se esperou. Aos 20 s o pedido falha sozinho.
 */
export function slowProgressLabel(seconds: number): string | null {
  if (seconds >= 12) return 'A ligação está muito lenta. A desistir em breve…';
  if (seconds >= 5) return 'A ligação está lenta, mas continuamos a tentar…';
  return null;
}
