import { describe, expect, it } from 'vitest';
import {
  countdownToChristmas,
  isAfterChristmas,
  isChristmasSeason,
  msUntilMidnight,
  nextChristmas,
} from './useChristmas';

describe('época de Natal', () => {
  it('começa a 12 de dezembro, incluindo o próprio dia', () => {
    expect(isChristmasSeason(new Date(2026, 11, 11, 23, 59))).toBe(false);
    expect(isChristmasSeason(new Date(2026, 11, 12, 0, 0))).toBe(true);
    expect(isChristmasSeason(new Date(2026, 11, 25, 12, 0))).toBe(true);
  });

  it('termina a 15 de janeiro, incluindo o próprio dia', () => {
    expect(isChristmasSeason(new Date(2027, 0, 15, 23, 59))).toBe(true);
    expect(isChristmasSeason(new Date(2027, 0, 16, 0, 0))).toBe(false);
  });

  it('fica fora da época no resto do ano', () => {
    expect(isChristmasSeason(new Date(2026, 5, 24))).toBe(false);
    expect(isChristmasSeason(new Date(2026, 10, 30))).toBe(false);
  });

  it('aponta para 25 de dezembro do ano em curso', () => {
    expect(nextChristmas(new Date(2026, 11, 1)).getFullYear()).toBe(2026);
    expect(nextChristmas(new Date(2026, 11, 25)).getDate()).toBe(25);
  });

  it('em janeiro conta para o Natal do ano seguinte', () => {
    expect(nextChristmas(new Date(2027, 0, 3)).getFullYear()).toBe(2027);
  });

  it('conta os dias até ao Natal sem valores negativos', () => {
    // 1 de dezembro de 2026 → 24 dias completos até 25 de dezembro.
    expect(countdownToChristmas(new Date(2026, 11, 1, 0, 0, 0)).days).toBe(24);
    // No próprio dia, a contagem está a zero em vez de negativa.
    const onTheDay = countdownToChristmas(new Date(2026, 11, 25, 0, 0, 0));
    expect(onTheDay).toEqual({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  });

  it('decompõe horas, minutos e segundos', () => {
    const from = new Date(2026, 11, 24, 22, 30, 15);
    const left = countdownToChristmas(from);
    expect(left).toEqual({ days: 0, hours: 1, minutes: 29, seconds: 45 });
  });

  it('distingue o dia de Natal dos dias seguintes, ainda na época', () => {
    // No próprio dia ainda se dá os parabéns.
    expect(isAfterChristmas(new Date(2026, 11, 25, 23, 59))).toBe(false);
    // A partir de 26, a saudação passa a memória — mas a época continua.
    expect(isAfterChristmas(new Date(2026, 11, 26, 0, 1))).toBe(true);
    expect(isChristmasSeason(new Date(2026, 11, 26, 0, 1))).toBe(true);
    // Fora da época não há "foi Natal" nenhum.
    expect(isAfterChristmas(new Date(2027, 1, 2))).toBe(false);
  });

  it('mede o tempo até à meia-noite', () => {
    const at2330 = msUntilMidnight(new Date(2026, 11, 12, 23, 30, 0));
    expect(at2330).toBe(30 * 60 * 1000);
    // À meia-noite em ponto, falta um dia inteiro (em hora de Verão pode dar
    // 23 ou 25 horas por causa do fuso — aqui o fuso é fixo no ambiente).
    expect(msUntilMidnight(new Date(2026, 11, 12, 0, 0, 0, 0))).toBeGreaterThan(0);
  });
});
