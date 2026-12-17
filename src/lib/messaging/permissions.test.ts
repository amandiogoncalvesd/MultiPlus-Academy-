import { describe, expect, it } from 'vitest';
import { canMessage, denialHint } from './permissions';
import { messagingAudience } from './audience';
import type { DirectoryPerson } from './audience';

/**
 * A tabela do `PLANO.md` §3, provada caso a caso. Se um dia alguém abrir a regra,
 * é aqui que se vê o que se abriu — e não numa consulta ao Supabase.
 */

const admin = { id: 'admin-1', role: 'ADMIN' as const, name: 'Direcção' };
const professor = { id: 'prof-1', role: 'PROFESSOR' as const, name: 'Esmeralda' };
const outroProfessor = { id: 'prof-2', role: 'PROFESSOR' as const, name: 'Nelson' };
const aluna = { id: 'aluna-1', role: 'ALUNO' as const, name: 'Ana' };
const colega = { id: 'aluno-2', role: 'ALUNO' as const, name: 'Bruno' };
const estranho = { id: 'aluno-3', role: 'ALUNO' as const, name: 'Carla' };

const mesmaTurma = { sharedCourseIds: ['curso-1'] };
const semTurma = { sharedCourseIds: [] };

describe('canMessage', () => {
  it('nunca deixa escrever a si próprio', () => {
    for (const person of [admin, professor, aluna]) {
      const decision = canMessage(person, person, mesmaTurma);
      expect(decision.allowed).toBe(false);
      expect(decision).toMatchObject({ denial: 'self' });
    }
  });

  it('a administração escreve a toda a gente', () => {
    for (const person of [professor, aluna, estranho]) {
      expect(canMessage(admin, person, semTurma).allowed).toBe(true);
    }
  });

  it('o professor escreve aos alunos dos seus cursos', () => {
    expect(canMessage(professor, aluna, mesmaTurma).allowed).toBe(true);
    expect(canMessage(professor, aluna, semTurma)).toMatchObject({
      allowed: false,
      denial: 'no-shared-course',
    });
  });

  it('o professor escreve a professores e à administração, partilhem ou não curso', () => {
    expect(canMessage(professor, outroProfessor, semTurma).allowed).toBe(true);
    expect(canMessage(professor, admin, semTurma).allowed).toBe(true);
  });

  it('o aluno escreve aos colegas da sua turma, não aos outros', () => {
    expect(canMessage(aluna, colega, mesmaTurma).allowed).toBe(true);
    expect(canMessage(aluna, estranho, semTurma)).toMatchObject({
      allowed: false,
      denial: 'no-shared-course',
    });
  });

  it('o aluno escreve ao professor que lhe dá aulas', () => {
    expect(canMessage(aluna, professor, mesmaTurma).allowed).toBe(true);
    expect(canMessage(aluna, professor, semTurma)).toMatchObject({
      allowed: false,
      denial: 'no-shared-course',
    });
  });

  it('o aluno chega à administração sem partilhar curso', () => {
    expect(canMessage(aluna, admin, semTurma).allowed).toBe(true);
  });

  it('cada recusa explica-se', () => {
    const decision = canMessage(aluna, estranho, semTurma);
    expect(decision.allowed).toBe(false);
    if (!decision.allowed) {
      expect(decision.reason.length).toBeGreaterThan(20);
      expect(decision.reason.endsWith('.')).toBe(true);
    }
  });

  it('a dica de cada papel fala do alcance, não do sistema', () => {
    for (const role of ['ALUNO', 'PROFESSOR', 'ADMIN'] as const) {
      const hint = denialHint(role);
      expect(hint.length).toBeGreaterThan(30);
      expect(hint).not.toMatch(/erro|falhou|indisponível/i);
    }
  });
});

describe('messagingAudience', () => {
  const people: DirectoryPerson[] = [admin, professor, outroProfessor, aluna, colega, estranho];

  // Ana e Bruno estão em curso-1; Esmeralda lecciona curso-1. Carla está em curso-2.
  const enrollments = [
    { studentId: aluna.id, courseId: 'curso-1' },
    { studentId: colega.id, courseId: 'curso-1' },
    { studentId: estranho.id, courseId: 'curso-2' },
  ];
  const courses = [
    { courseId: 'curso-1', teacherId: professor.id },
    { courseId: 'curso-2', teacherId: outroProfessor.id },
  ];

  it('dá à aluna a turma, o professor dela e a administração', () => {
    const audience = messagingAudience({ me: aluna, people, enrollments, courses });
    const allowed = audience.filter((entry) => entry.allowed).map((entry) => entry.person.name);

    expect(allowed).toEqual(['Direcção', 'Esmeralda', 'Bruno']);
  });

  it('deixa de fora quem não partilha curso, com motivo', () => {
    const audience = messagingAudience({ me: aluna, people, enrollments, courses });
    const blocked = audience.filter((entry) => !entry.allowed);

    expect(blocked.map((entry) => entry.person.name).sort()).toEqual(['Carla', 'Nelson']);
    for (const entry of blocked) expect(entry.reason).toBeTruthy();
  });

  it('o professor vê os seus alunos e não os alunos de outro professor', () => {
    const audience = messagingAudience({ me: professor, people, enrollments, courses });
    const allowed = audience.filter((entry) => entry.allowed).map((entry) => entry.person.name);

    expect(allowed).toContain('Ana');
    expect(allowed).toContain('Bruno');
    expect(allowed).not.toContain('Carla');
  });

  it('a administração não se vê a si própria na lista', () => {
    const audience = messagingAudience({ me: admin, people, enrollments, courses });
    expect(audience.map((entry) => entry.person.id)).not.toContain(admin.id);
    expect(audience.every((entry) => entry.allowed)).toBe(true);
  });

  it('não inventa turma quando não há matrículas', () => {
    const audience = messagingAudience({ me: aluna, people, enrollments: [], courses: [] });
    const allowed = audience.filter((entry) => entry.allowed).map((entry) => entry.person.name);

    // só a administração: sem matrículas, não há colegas nem professores
    expect(allowed).toEqual(['Direcção']);
  });
});
