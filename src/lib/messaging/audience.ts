import type { UserRole } from '../../types';
import { canMessage, type MessagingPerson } from './permissions';

/**
 * A turma de cada pessoa, a partir de matrículas e de quem lecciona o quê.
 *
 * Separado de `canMessage` de propósito: a regra é pura e testa-se com nomes
 * inventados; a resolução de cursos vive aqui e testa-se com tabelas pequenas.
 * No serviço, isto é uma consulta; aqui é só aritmética de conjuntos.
 */

export type DirectoryPerson = { id: string; role: UserRole; name?: string };

export type Enrollment = { studentId: string; courseId: string };

export type CourseStaff = { courseId: string; teacherId: string | null };

export type Audience = {
  person: DirectoryPerson;
  allowed: boolean;
  /** Cursos em comum — vazio quando não estudam nem leccionam nada juntos. */
  sharedCourseIds: string[];
  reason?: string;
};

/** Cursos em que uma pessoa entra: como aluno (matrícula) ou como professor. */
export function coursesOf(
  person: DirectoryPerson,
  enrollments: Enrollment[],
  courses: CourseStaff[],
): Set<string> {
  const courseIds = new Set<string>();
  if (person.role === 'ALUNO') {
    for (const enrollment of enrollments) {
      if (enrollment.studentId === person.id) courseIds.add(enrollment.courseId);
    }
  }
  for (const course of courses) {
    if (course.teacherId === person.id) courseIds.add(course.courseId);
  }
  return courseIds;
}

export function sharedCourses(
  subject: DirectoryPerson,
  other: DirectoryPerson,
  enrollments: Enrollment[],
  courses: CourseStaff[],
): string[] {
  const mine = coursesOf(subject, enrollments, courses);
  const theirs = coursesOf(other, enrollments, courses);
  return [...mine].filter((courseId) => theirs.has(courseId));
}

/**
 * A lista de contactos de alguém, com o motivo de cada recusa.
 *
 * Devolve também quem fica de fora: o ecrã não mostra quem não pode receber
 * mensagem, mas a contagem explica porque é que a lista é curta.
 */
export function messagingAudience(input: {
  me: DirectoryPerson;
  people: DirectoryPerson[];
  enrollments: Enrollment[];
  courses: CourseStaff[];
}): Audience[] {
  const { me, people, enrollments, courses } = input;

  return people
    .filter((person) => person.id !== me.id)
    .map((person) => {
      const shared = sharedCourses(me, person, enrollments, courses);
      const decision = canMessage(
        me as MessagingPerson,
        person as MessagingPerson,
        { sharedCourseIds: shared },
      );
      return {
        person,
        allowed: decision.allowed,
        sharedCourseIds: shared,
        reason: decision.allowed ? undefined : decision.reason,
      };
    })
    // Administração primeiro (é a quem todos podem escrever), depois por nome.
    .sort((a, b) => {
      if (a.person.role !== b.person.role) {
        const order: Record<UserRole, number> = { ADMIN: 0, PROFESSOR: 1, ALUNO: 2 };
        return order[a.person.role] - order[b.person.role];
      }
      return (a.person.name ?? '').localeCompare(b.person.name ?? '', 'pt');
    });
}
