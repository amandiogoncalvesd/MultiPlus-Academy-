import { describe, expect, it } from 'vitest';
import {
  buildAttention,
  buildMetrics,
  countActiveStudents,
  rankCoursesByEnrollment,
} from './overview';
import type { User } from '../../types';
import type { AdminCourse, AdminEnrollment } from '../../components/admin/types';

function user(overrides: Partial<User>): User {
  return {
    id: 'u1',
    email: 'a@b.pt',
    firstName: 'A',
    lastName: 'B',
    role: 'ALUNO',
    status: 'ACTIVE',
    streak: 0,
    longestStreak: 0,
    totalHoursLearned: 0,
    ...overrides,
  };
}

function course(overrides: Partial<AdminCourse>): AdminCourse {
  return {
    id: 'c1',
    title: 'Inglês Jurídico',
    description: null,
    duration: null,
    status: 'PUBLISHED',
    price: null,
    teacherId: null,
    teacherName: null,
    createdAt: null,
    ...overrides,
  };
}

function enrollment(courseId: string, status = 'ACTIVE'): AdminEnrollment {
  return { id: `e-${courseId}-${status}`, courseId, status };
}

describe('contagem de alunos', () => {
  it('só soma contas que conseguem mesmo entrar', () => {
    const users = [
      user({ id: '1', status: 'ACTIVE' }),
      user({ id: '2', status: 'SUSPENDED' }),
      user({ id: '3', status: 'INACTIVE' }),
      user({ id: '4', role: 'PROFESSOR', status: 'ACTIVE' }),
    ];
    expect(countActiveStudents(users)).toBe(1);
  });

  it('a métrica diz quantas contas existem, para não parecer que desapareceram', () => {
    const metrics = buildMetrics({
      users: [user({ id: '1' }), user({ id: '2', status: 'SUSPENDED' })],
      courses: [],
      enrollments: [],
      certificates: [],
    });
    const alunos = metrics.find((metric) => metric.id === 'alunos');
    expect(alunos?.value).toBe(1);
    expect(alunos?.detail).toBe('de 2 conta(s) de aluno');
  });
});

describe('fila de atenção', () => {
  const base = {
    users: [user({})],
    courses: [course({ status: 'PUBLISHED' })],
    enrollments: [enrollment('c1')],
    certificates: [],
  };

  it('não inventa avisos quando está tudo tratado', () => {
    expect(buildAttention(base)).toEqual([]);
  });

  it('avisa das contas que ainda usam a palavra-passe padrão', () => {
    const items = buildAttention({ ...base, users: [user({ mustChangePassword: true })] });
    expect(items.map((item) => item.id)).toContain('palavra-passe-padrao');
  });

  it('distingue suspensa de inactiva, em vez de chamar suspenso a tudo', () => {
    const items = buildAttention({
      ...base,
      users: [user({ id: '1', status: 'SUSPENDED' }), user({ id: '2', status: 'INACTIVE' })],
    });
    expect(items.map((item) => item.id)).toEqual(['suspensas', 'inativas']);
  });

  it('avisa quando não há curso publicado', () => {
    const items = buildAttention({ ...base, courses: [course({ status: 'DRAFT' })] });
    expect(items.map((item) => item.id)).toContain('sem-curso-publicado');
  });
});

describe('cursos por matrícula', () => {
  it('ordena pelo número de inscritos e corta no limite', () => {
    const ranked = rankCoursesByEnrollment(
      {
        courses: [
          course({ id: 'a', title: 'A' }),
          course({ id: 'b', title: 'B' }),
          course({ id: 'c', title: 'C' }),
        ],
        enrollments: [
          enrollment('b'),
          enrollment('b'),
          enrollment('a'),
          enrollment('a', 'CANCELLED'),
        ],
      },
      2,
    );
    expect(ranked.map((entry) => entry.course.id)).toEqual(['b', 'a']);
    expect(ranked[0].count).toBe(2);
    // A matrícula cancelada de «a» não conta: a coluna diz «activas».
    expect(ranked[1].count).toBe(1);
  });
});
