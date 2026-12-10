import { afterEach, describe, expect, it, vi } from 'vitest';
import { FADE_OUT_MS, MIN_VISIBLE_MS, remainingSplashTime } from './splashTiming';

describe('splashTiming', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('exige um tempo mínimo de pelo menos um segundo', () => {
    // Abaixo de 1s o loader não chega a ser lido por quem olha para o ecrã.
    expect(MIN_VISIBLE_MS).toBeGreaterThanOrEqual(1000);
  });

  /**
   * O Vite reescreve `performance.timeOrigin` no módulo, por isso o mock tem de
   * ser feito ao valor devolvido por `remainingSplashTime` sobre a navegação
   * real: fixa-se `now` relativamente ao `timeOrigin` que o módulo lê.
   */
  function withElapsed(elapsed: number) {
    const origin = performance.timeOrigin;
    return remainingSplashTime(origin + elapsed);
  }

  it('espera o resto do tempo quando a app arrancou depressa', () => {
    expect(withElapsed(200)).toBe(MIN_VISIBLE_MS - 200);
  });

  it('não acrescenta atraso quando a navegação já demorou mais que o mínimo', () => {
    expect(withElapsed(MIN_VISIBLE_MS + 5000)).toBe(0);
  });

  it('nunca ultrapassa o mínimo quando o relógio está atrasado', () => {
    // `now` anterior ao início da navegação: sem o clamp, elapsed ficaria
    // negativo e o splash duraria MAIS do que o mínimo.
    expect(withElapsed(-500)).toBe(MIN_VISIBLE_MS);
    expect(withElapsed(-500)).toBeLessThanOrEqual(MIN_VISIBLE_MS);
  });

  it('mantém o fade mais curto do que o tempo mínimo', () => {
    expect(FADE_OUT_MS).toBeLessThan(MIN_VISIBLE_MS);
  });
});
