import { describe, expect, it } from 'vitest';
import { canMessage, denialHint, roleLabel } from './permissions';

/**
 * A tabela de `can_send_message` (migração `021`), provada caso a caso.
 *
 * Estes casos foram corridos também contra a base, com uma sessão real de cada
 * papel e duas turmas — o resultado está no `PLANO.md` §11. Aqui ficam para
 * correrem em cada `npm test`, sem depender da base.
 *
 * O servidor é quem decide; esta função serve para o ecrã explicar antes de o
 * servidor recusar.
 */

const admin = { id: 'admin-1', role: 'ADMIN' as const, name: 'Direcção' };
const professor = { id: 'prof-1', role: 'PROFESSOR' as const, name: 'Esmeralda' };
const outroProfessor = { id: 'prof-2', role: 'PROFESSOR' as const, name: 'Nelson' };
const aluna = { id: 'aluna-1', role: 'ALUNO' as const, name: 'Ana' };
const colega = { id: 'aluno-2', role: 'ALUNO' as const, name: 'Bruno' };
const estranho = { id: 'aluno-3', role: 'ALUNO' as const, name: 'Carla' };

const mesmaTurma = { sharedGroups: ['Turma A'] };
const semTurma = { sharedGroups: [] };

describe('canMessage', () => {
  it('nunca deixa escrever a si próprio', () => {
    for (const person of [admin, professor, aluna]) {
      const decision = canMessage(person, person, mesmaTurma);
      expect(decision.allowed).toBe(false);
      expect(decision).toMatchObject({ denial: 'self' });
    }
  });

  it('a administração escreve a toda a gente, com ou sem turma em comum', () => {
    for (const person of [professor, outroProfessor, aluna, estranho]) {
      expect(canMessage(admin, person, semTurma).allowed).toBe(true);
    }
  });

  it('o professor escreve aos alunos das suas turmas', () => {
    expect(canMessage(professor, aluna, mesmaTurma).allowed).toBe(true);
    expect(canMessage(professor, aluna, semTurma)).toMatchObject({
      allowed: false,
      denial: 'no-shared-group',
    });
  });

  it('o professor escreve a professores e à administração, partilhem ou não turma', () => {
    expect(canMessage(professor, outroProfessor, semTurma).allowed).toBe(true);
    expect(canMessage(professor, admin, semTurma).allowed).toBe(true);
  });

  it('o aluno escreve aos colegas da sua turma, não aos das outras', () => {
    expect(canMessage(aluna, colega, mesmaTurma).allowed).toBe(true);
    expect(canMessage(aluna, estranho, semTurma)).toMatchObject({
      allowed: false,
      denial: 'no-shared-group',
    });
  });

  it('o aluno escreve ao professor que lhe dá aulas, não a outro', () => {
    expect(canMessage(aluna, professor, mesmaTurma).allowed).toBe(true);
    expect(canMessage(aluna, outroProfessor, semTurma)).toMatchObject({
      allowed: false,
      denial: 'no-shared-group',
    });
  });

  it('o aluno chega à administração sem partilhar turma', () => {
    expect(canMessage(aluna, admin, semTurma).allowed).toBe(true);
  });

  it('continua uma conversa já aberta, mesmo sem turma em comum', () => {
    expect(
      canMessage(aluna, estranho, { sharedGroups: [], hasConversation: true }).allowed,
    ).toBe(true);
    expect(
      canMessage(estranho, aluna, { sharedGroups: [], hasConversation: true }).allowed,
    ).toBe(true);
    expect(
      canMessage(professor, aluna, { sharedGroups: [], hasConversation: true }).allowed,
    ).toBe(true);
  });

  it('sem conversa e sem turma, a primeira mensagem não passa', () => {
    expect(canMessage(estranho, aluna, { sharedGroups: [] }).allowed).toBe(false);
  });

  it('cada recusa explica-se', () => {
    const decision = canMessage(aluna, estranho, semTurma);
    expect(decision.allowed).toBe(false);
    if (!decision.allowed) {
      expect(decision.reason.length).toBeGreaterThan(20);
      expect(decision.reason.endsWith('.')).toBe(true);
    }
  });
});

describe('textos do ecrã', () => {
  it('a dica de cada papel fala do alcance, não do sistema', () => {
    for (const role of ['ALUNO', 'PROFESSOR', 'ADMIN'] as const) {
      const hint = denialHint(role);
      expect(hint.length).toBeGreaterThan(30);
      expect(hint).not.toMatch(/erro|falhou|indisponível|supabase/i);
    }
  });

  it('a dica do aluno promete a turma e a administração', () => {
    expect(denialHint('ALUNO')).toMatch(/colegas da sua turma/);
    expect(denialHint('ALUNO')).toMatch(/administração/);
  });

  it('os papéis têm nome em português', () => {
    expect(roleLabel('ADMIN')).toBe('Administração');
    expect(roleLabel('PROFESSOR')).toBe('Professor');
    expect(roleLabel('ALUNO')).toBe('Aluno');
  });
});
