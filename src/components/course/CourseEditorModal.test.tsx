import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';

/**
 * O construtor de aulas num só ecrã.
 *
 * Antes era um modal com separadores e um sub-ecrã: para ver o que o aluno
 * recebia era preciso sair da edição. Agora a lista está à esquerda, o editor
 * no meio e a pré-visualização ao lado — e é isso que se prova aqui, sem
 * browser: as três colunas existem ao mesmo tempo e reagem à aula escolhida.
 */

const getLessons = vi.fn();
const updateLesson = vi.fn();

vi.mock('../../services/supabase/lessonService', () => ({
  lessonService: {
    getLessons: (...args: unknown[]) => getLessons(...args),
    updateLesson: (...args: unknown[]) => updateLesson(...args),
    createLesson: vi.fn(),
    deleteLesson: vi.fn(),
    reorderLessons: vi.fn(),
    getMaterials: vi.fn().mockResolvedValue([]),
    addMaterial: vi.fn(),
  },
}));

vi.mock('../../services/supabase/courseService', () => ({
  courseService: {
    getCourseById: vi.fn().mockResolvedValue(null),
    updateCourse: vi.fn(),
    createCourse: vi.fn(),
    uploadCover: vi.fn(),
  },
}));

vi.mock('../../services/supabase/enrollmentService', () => ({
  enrollmentService: {
    getCourseStudents: vi.fn().mockResolvedValue([]),
    unenrollStudent: vi.fn(),
    enrollStudents: vi.fn(),
    getStudents: vi.fn().mockResolvedValue([]),
  },
}));


vi.mock('../auth/AuthProvider', () => ({
  useAuth: () => ({ role: 'PROFESSOR', user: { id: 'prof-1', email: 'prof@exemplo.ao' } }),
}));

vi.mock('../ui/Toast', () => {
  const toast = { success: vi.fn(), error: vi.fn(), info: vi.fn() };
  return { useToast: () => toast };
});

vi.mock('../instructor/StudentSelector', () => ({ default: () => null }));
vi.mock('../admin/ConfirmDialog', () => ({ default: () => null }));

/**
 * O cliente Supabase é um duplo: qualquer cadeia de métodos resolve para uma
 * lista vazia. O que este teste observa é o ecrã, não as consultas.
 */
vi.mock('../../lib/supabase/client', () => {
  const empty = { data: [] as unknown[], error: null };
  const single = { data: null as unknown, error: null };

  const query = (terminal: { data: unknown; error: null }) =>
    new Proxy(
      {},
      {
        get: (_target, prop) => {
          if (prop === 'then') {
            return (resolve: (value: { data: unknown; error: null }) => unknown) =>
              Promise.resolve(terminal).then(resolve);
          }
          if (prop === 'single' || prop === 'maybeSingle') return () => query(single);
          return () => query(terminal);
        },
      },
    );

  return { supabase: { from: () => query(empty), storage: { from: () => query(empty) } } };
});

const { default: CourseEditorModal } = await import('./CourseEditorModal');

const lessons = [
  {
    id: 'l1',
    course_id: 'c1',
    titulo: 'Blocos do Kwanza',
    descricao: 'Quem concede e porquê.',
    video_url: 'https://www.youtube.com/watch?v=abc',
    ordem: 1,
    duracao: '45 min',
    status: 'PUBLISHED',
    quiz: [{ question: 'Quem concede?', options: ['O BNA', 'A escola'], correctAnswer: 0 }],
    access_starts_at: '2026-02-03T10:00:00Z',
    access_ends_at: '2026-02-10T10:00:00Z',
  },
  {
    id: 'l2',
    course_id: 'c1',
    titulo: 'Mercado cambial',
    descricao: '',
    video_url: '',
    ordem: 2,
    duracao: '30 min',
    status: 'DRAFT',
    quiz: null,
  },
];

beforeEach(() => {
  vi.clearAllMocks();
  getLessons.mockResolvedValue(lessons);
});

async function chooseLesson(title: RegExp) {
  const list = screen.getByRole('complementary', { name: 'Aulas do curso' });
  fireEvent.click(within(list).getAllByRole('button', { name: title })[0]);
}

async function openBuilder() {
  render(<CourseEditorModal courseId="c1" onClose={() => {}} onSave={() => {}} />);
  fireEvent.click(await screen.findByRole('button', { name: /^Aulas \(/ }));
  return screen.findByRole('region', { name: 'Editor da aula' });
}

describe('construtor de aulas', () => {
  it('mostra a lista, o editor e a pré-visualização ao mesmo tempo', async () => {
    await openBuilder();

    // esquerda: as duas aulas, pela ordem do servidor
    expect(screen.getByRole('complementary', { name: 'Aulas do curso' })).toBeTruthy();
    expect(screen.getByText('AULA #1')).toBeTruthy();
    expect(screen.getByText('AULA #2')).toBeTruthy();

    // meio: ainda sem aula escolhida
    expect(screen.getByText('Escolha uma aula à esquerda')).toBeTruthy();

    // direita: a pré-visualização à espera de uma aula
    expect(screen.getByRole('complementary', { name: 'Pré-visualização do aluno' })).toBeTruthy();
    expect(screen.getByText('Escolha uma aula para ver o cartão que o aluno recebe.')).toBeTruthy();
  });

  it('resume as aulas em cima da lista', async () => {
    await openBuilder();

    expect(screen.getByText('2 aulas · 1 publicada · 1 em rascunho')).toBeTruthy();
  });

  it('ao escolher uma aula, o editor e o cartão do aluno aparecem juntos', async () => {
    await openBuilder();

    await chooseLesson(/Blocos do Kwanza/);

    await waitFor(() => expect(screen.getByLabelText('Título da aula')).toHaveValue('Blocos do Kwanza'));
    expect(screen.getAllByText('Blocos do Kwanza').length).toBeGreaterThan(1);
    expect(screen.getByText('Acesso de 03/02/2026 a 10/02/2026.')).toBeTruthy();
    expect(screen.getByText('Vídeo em youtube.com')).toBeTruthy();
    expect(screen.getByText('Quem concede?')).toBeTruthy();
  });

  it('diz quantas perguntas ainda não dão para mostrar', async () => {
    getLessons.mockResolvedValue([
      {
        ...lessons[0],
        quiz: [
          { question: 'Quem concede?', options: ['O BNA', 'A escola'], correctAnswer: 0 },
          { question: '', options: ['', ''], correctAnswer: 0 },
        ],
      },
    ]);

    await openBuilder();
    await chooseLesson(/Blocos do Kwanza/);

    await waitFor(() =>
      expect(screen.getByText('1 pergunta(s) por completar não aparecem aqui.')).toBeTruthy(),
    );
  });
});
