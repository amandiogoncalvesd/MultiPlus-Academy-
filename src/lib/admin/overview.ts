import { User } from '../../types';
import type { AdminCertificate, AdminCourse, AdminEnrollment } from '../../components/admin/types';

/**
 * Os números da visão geral, calculados fora do componente.
 *
 * Estavam dentro do JSX e dois deles diziam outra coisa: «Alunos ativos» contava
 * todas as contas de aluno, suspensas incluídas. Aqui a regra é explícita e
 * testável — e há um teste a fixá-la.
 */

export interface OverviewInput {
  users: User[];
  courses: AdminCourse[];
  enrollments: AdminEnrollment[];
  certificates: AdminCertificate[];
}

export interface OverviewMetric {
  id: 'alunos' | 'professores' | 'cursos' | 'certificados';
  label: string;
  value: number;
  detail: string;
  tab: string;
}

export interface AttentionItem {
  id: string;
  label: string;
  tab: string;
  tone: 'amber' | 'red';
}

/** Uma conta só conta como aluno activo se puder mesmo entrar. */
export function countActiveStudents(users: User[]): number {
  return users.filter((user) => user.role === 'ALUNO' && user.status === 'ACTIVE').length;
}

export function countActiveEnrollments(enrollments: AdminEnrollment[]): number {
  return enrollments.filter((enrollment) => enrollment.status === 'ACTIVE').length;
}

export function buildMetrics({
  users,
  courses,
  enrollments,
  certificates,
}: OverviewInput): OverviewMetric[] {
  const students = countActiveStudents(users);
  const studentAccounts = users.filter((user) => user.role === 'ALUNO').length;
  const published = courses.filter((course) => course.status === 'PUBLISHED').length;

  return [
    {
      id: 'alunos',
      label: 'Alunos com acesso',
      value: students,
      detail: `de ${studentAccounts} conta(s) de aluno`,
      tab: 'utilizadores',
    },
    {
      id: 'professores',
      label: 'Professores',
      value: users.filter((user) => user.role === 'PROFESSOR').length,
      detail: 'Contas de professor',
      tab: 'utilizadores',
    },
    {
      id: 'cursos',
      label: 'Cursos publicados',
      value: published,
      detail: `de ${courses.length} curso(s)`,
      tab: 'cursos',
    },
    {
      id: 'certificados',
      label: 'Certificados',
      value: certificates.length,
      detail: 'Emitidos até hoje',
      tab: 'certificados',
    },
  ];
}

/**
 * O que ainda pede uma decisão de alguém. Vazio não é «tudo bem» nem «falhou»:
 * é uma frase que o diz.
 */
export function buildAttention({ users, courses, enrollments }: OverviewInput): AttentionItem[] {
  const suspended = users.filter((user) => user.status === 'SUSPENDED').length;
  const inactive = users.filter((user) => user.status === 'INACTIVE').length;
  const pendingPassword = users.filter((user) => user.mustChangePassword).length;
  const items: AttentionItem[] = [];

  if (!courses.some((course) => course.status === 'PUBLISHED')) {
    items.push({
      id: 'sem-curso-publicado',
      label: 'Nenhum curso publicado. O catálogo fica vazio para os visitantes.',
      tab: 'cursos',
      tone: 'amber',
    });
  }

  if (countActiveEnrollments(enrollments) === 0) {
    items.push({
      id: 'sem-matriculas',
      label: 'Sem matrículas activas. Abra uma turma para começar a inscrever.',
      tab: 'cursos',
      tone: 'amber',
    });
  }

  if (pendingPassword > 0) {
    items.push({
      id: 'palavra-passe-padrao',
      label: `${pendingPassword} conta(s) ainda usam a palavra-passe padrão.`,
      tab: 'utilizadores',
      tone: 'amber',
    });
  }

  if (suspended > 0) {
    items.push({
      id: 'suspensas',
      label: `${suspended} conta(s) suspensa(s) sem acesso.`,
      tab: 'utilizadores',
      tone: 'red',
    });
  }

  if (inactive > 0) {
    items.push({
      id: 'inativas',
      label: `${inactive} conta(s) inactiva(s), à espera de reactivação.`,
      tab: 'utilizadores',
      tone: 'red',
    });
  }

  return items;
}

export interface CourseRank {
  course: AdminCourse;
  count: number;
}

/**
 * Cursos por número de matrículas activas, do maior para o menor.
 *
 * Só as activas: uma matrícula cancelada descreve o passado, e o cartão mede a
 * turma que existe hoje. Como a coluna diz «activas», não há dúvida do que conta.
 */
export function rankCoursesByEnrollment(
  { courses, enrollments }: Pick<OverviewInput, 'courses' | 'enrollments'>,
  limit = 4,
): CourseRank[] {
  return courses
    .map((course) => ({
      course,
      count: enrollments.filter(
        (enrollment) => enrollment.courseId === course.id && enrollment.status === 'ACTIVE',
      ).length,
    }))
    .sort((a, b) => b.count - a.count || a.course.title.localeCompare(b.course.title, 'pt'))
    .slice(0, limit);
}
