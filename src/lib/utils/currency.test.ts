import { describe, expect, it } from 'vitest';
import { formatKz, parseKz } from './currency';

describe('formatKz', () => {
  it('escreve o milhar com ponto e sem cêntimos', () => {
    expect(formatKz(450000)).toBe('450.000 Kz');
    expect(formatKz('1200000')).toBe('1.200.000 Kz');
    expect(formatKz(75000.4)).toBe('75.000 Kz');
  });

  it('um curso sem preço não custa zero', () => {
    expect(formatKz(null)).toBeNull();
    expect(formatKz(undefined)).toBeNull();
    expect(formatKz('')).toBeNull();
    expect(formatKz('a combinar')).toBeNull();
  });
});

describe('parseKz', () => {
  it('lê o ponto como milhar', () => {
    expect(parseKz('450.000')).toBe(450000);
    expect(parseKz('1.200.000 Kz')).toBe(1200000);
  });

  it('lê a vírgula como decimal', () => {
    expect(parseKz('450.000,50')).toBe(450001);
    expect(parseKz('1 200 000')).toBe(1200000);
  });

  it('números passam como estão, arredondados', () => {
    expect(parseKz(450000)).toBe(450000);
    expect(parseKz(999.6)).toBe(1000);
  });

  it('campo vazio ou lixo devolve null, não zero', () => {
    expect(parseKz('')).toBeNull();
    expect(parseKz('   ')).toBeNull();
    expect(parseKz('a combinar')).toBeNull();
  });
});
