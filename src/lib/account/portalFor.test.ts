import { describe, expect, it } from 'vitest';
import { portalForAccount } from './portalFor';

describe('portalForAccount', () => {
  it('a administração abre o painel da administração', () => {
    expect(portalForAccount('ADMIN')).toBe('admin');
  });

  it('o professor abre o painel do professor', () => {
    expect(portalForAccount('PROFESSOR')).toBe('instructor');
  });

  it('o aluno abre o painel do aluno', () => {
    expect(portalForAccount('ALUNO')).toBe('student');
  });

  it('sem papel conhecido não fica sem painel', () => {
    expect(portalForAccount(null)).toBe('student');
    expect(portalForAccount(undefined)).toBe('student');
    expect(portalForAccount('OUTRA_COISA')).toBe('student');
  });
});
