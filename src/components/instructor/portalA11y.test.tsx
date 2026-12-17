import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import axe from 'axe-core';
import { fireEvent, waitFor } from '@testing-library/react';
import InstructorCoursesTab from './InstructorCoursesTab';
import CategoryPicker from '../course/CategoryPicker';
import type { Course } from '../../types';

/**
 * Auditoria de acessibilidade do portal do professor, em jsdom.
 *
 * Sem browser neste ambiente, a verificação corre com `axe-core` sobre o DOM
 * renderizado — apanha nomes acessíveis em falta, campos sem etiqueta, botões
 * sem texto, hierarquia de títulos e ARIA inválida. O contraste de cor não é
 * avaliado aqui (o jsdom não calcula layout); para esse, os pares de cor estão
 * anotados no próprio código.
 */

vi.mock('../../services/supabase/courseService', () => ({
  courseService: {
    getTeacherCourses: vi.fn().mockResolvedValue([]),
    updateCourse: vi.fn(),
    createCourse: vi.fn(),
    deleteCourse: vi.fn(),
    uploadCover: vi.fn(),
  },
}));

vi.mock('../../services/supabase/enrollmentService', () => ({
  enrollmentService: {
    getCourseStudents: vi.fn().mockResolvedValue([]),
    enrollStudents: vi.fn(),
    unenrollStudent: vi.fn(),
    getStudents: vi.fn().mockResolvedValue([]),
  },
}));

vi.mock('../ui/Toast', () => {
  const toast = { success: vi.fn(), error: vi.fn(), info: vi.fn() };
  return { useToast: () => toast, toast };
});

vi.mock('../ui/confirmDialog', () => ({
  confirmDialog: vi.fn().mockResolvedValue(true),
}));

vi.mock('../../services/supabase/categoryService', () => ({
  categoryService: {
    list: vi.fn().mockResolvedValue([
      { id: 'cat-1', name: 'Negócios', created_by: null, is_active: true },
    ]),
    create: vi.fn(),
  },
}));

/** Regras em violação, com a explicação do axe — falhar sem se saber porquê não serve. */
async function violationsOf(node: Element): Promise<string[]> {
  const results = await axe.run(node, {
    // O jsdom não calcula cor nem layout: o contraste é revisto à mão, no código.
    rules: { 'color-contrast': { enabled: false } },
  });
  return results.violations.map((violation) => `${violation.id}: ${violation.help}`);
}

const course = (over: Partial<Course> = {}): Course => ({
  id: 'c1',
  slug: 'c1',
  title: 'Inglês para negócios',
  subtitle: 'Programa de conversação',
  summary: '',
  duration: '12 semanas',
  hours: '',
  language: '',
  price: '450.000 Kz',
  targetAudience: [],
  modules: [],
  status: 'DRAFT',
  teacher_id: 'prof-1',
  level: 'Intermédio',
  category: 'Negócios',
  ...over,
});

describe('portal do professor — acessibilidade', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('a lista de cursos não tem violações', async () => {
    const { container } = render(
      <InstructorCoursesTab
        courses={[course(), course({ id: 'c2', title: 'Inglês jurídico', status: 'PUBLISHED' })]}
        onUpdateCourses={vi.fn()}
      />,
    );

    expect(screen.getByRole('heading', { name: /meus cursos/i })).toBeInTheDocument();
    expect(await violationsOf(container)).toEqual([]);
  });

  it('o estado vazio também não tem violações', async () => {
    const { container } = render(<InstructorCoursesTab courses={[]} onUpdateCourses={vi.fn()} />);
    expect(await violationsOf(container)).toEqual([]);
  });

  it('a pesquisa sem resultados não tem violações', async () => {
    const { container } = render(
      <InstructorCoursesTab courses={[course()]} onUpdateCourses={vi.fn()} search="nada a ver" />,
    );
    expect(await violationsOf(container)).toEqual([]);
  });

  it('a gestão de alunos do curso não tem violações', async () => {
    const { container } = render(
      <InstructorCoursesTab courses={[course()]} onUpdateCourses={vi.fn()} />,
    );

    fireEvent.click(screen.getByRole('button', { name: /matrículas e alunos de inglês para negócios/i }));
    await waitFor(() => expect(screen.getByRole('button', { name: /voltar/i })).toBeInTheDocument());

    expect(await violationsOf(container)).toEqual([]);
  });
});
