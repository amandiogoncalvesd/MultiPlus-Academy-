import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { ThemeProvider } from '../../contexts/ThemeContext';
import { ToastProvider } from '../ui/Toast';
import { normalizeUserInsights } from '../../lib/admin/insights';

/**
 * A ficha é o ecrã com mais poder do produto: muda papéis, suspende contas,
 * apaga pessoas. Tem de ser operável por teclado e legível por leitor de ecrã —
 * um botão de «apagar conta» que só existe para o rato é um risco, não uma
 * funcionalidade.
 */

const getUserInsights = vi.fn();
const getHourMatrix = vi.fn();

vi.mock('../../services/supabase/analyticsService', () => ({
  analyticsService: {
    getUserInsights: (...args: unknown[]) => getUserInsights(...args),
    getHourMatrix: (...args: unknown[]) => getHourMatrix(...args),
  },
}));

vi.mock('../../lib/supabase/client', () => ({
  supabase: {
    from: () => ({
      select: () => ({
        order: () => Promise.resolve({ data: [], error: null }),
      }),
      update: () => ({ eq: () => Promise.resolve({ error: null }) }),
      insert: () => Promise.resolve({ error: null }),
      delete: () => ({ eq: () => ({ eq: () => Promise.resolve({ error: null }) }) }),
    }),
  },
}));

const { default: UserRecordDialog } = await import('./UserRecordDialog');

const insights = normalizeUserInsights({
  profile: {
    id: 'u1',
    name: 'Ana Silva',
    email: 'ana@exemplo.pt',
    role: 'ALUNO',
    status: 'ACTIVE',
    created_at: '2026-01-10T09:00:00Z',
    last_sign_in_at: '2026-12-06T10:00:00Z',
  },
  totals: {
    sessions: 4,
    page_views: 22,
    active_days: 3,
    lessons_opened: 2,
    lessons_completed: 1,
    video_seconds: 900,
    messages_sent: 3,
    courses: 1,
    courses_active: 1,
  },
  daily: [{ day: '2026-12-06', sessions: 2, page_views: 12, lessons: 1 }],
  hours: [{ hour: 20, count: 4 }],
  paths: [{ path: '/aluno?tab=aulas', views: 9 }],
  courses: [
    {
      course_id: 'c1',
      title: 'Inglês jurídico',
      status: 'ACTIVE',
      lessons_total: 4,
      lessons_completed: 1,
      lessons_opened: 2,
      video_seconds: 900,
    },
  ],
  lessons: [
    { lesson_id: 'l1', title: 'Aula 1', course_id: 'c1', course_title: 'Inglês jurídico', opened: true, completed: true },
    { lesson_id: 'l2', title: 'Aula 2', course_id: 'c1', course_title: 'Inglês jurídico', opened: true, completed: false },
  ],
  attendance: { total: 2, by_status: { PRESENT: 2 } },
  grades: [{ title: 'Teste 1', score: 14, points_possible: 20, status: 'PUBLISHED' }],
  events: [
    { id: 'e1', type: 'SESSION_START', path: '/aluno', metadata: { device: 'Chrome · Android' }, at: '2026-12-06T10:00:00Z' },
    { id: 'e2', type: 'PAGE_VIEW', path: '/aluno?tab=aulas', at: '2026-12-06T10:01:00Z' },
  ],
});

beforeEach(() => {
  getUserInsights.mockReset();
  getUserInsights.mockResolvedValue(insights);
  getHourMatrix.mockReset();
  getHourMatrix.mockResolvedValue([
    { weekday: 1, hour: 20, count: 3 },
    { weekday: 2, hour: 8, count: 1 },
  ]);
});

function renderDialog() {
  return render(
    <ThemeProvider>
      <ToastProvider>
        <UserRecordDialog userId="u1" onClose={() => undefined} />
      </ToastProvider>
    </ThemeProvider>,
  );
}

async function violations(node: HTMLElement) {
  const results = await axe.run(node, { rules: { 'color-contrast': { enabled: false } } });
  return results.violations.map((violation) => `${violation.id}: ${violation.help}`);
}

describe('acessibilidade da ficha do utilizador', () => {
  it('abre como diálogo nomeado e sem violações', async () => {
    const { container } = renderDialog();

    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveAccessibleName(/Ana Silva/);
    await screen.findByText(/páginas abertas/i);

    expect(await violations(container)).toEqual([]);
  });

  it('percorre as secções por teclado', async () => {
    renderDialog();
    const user = userEvent.setup();

    const resumo = await screen.findByRole('tab', { name: 'Resumo' });
    expect(resumo).toHaveAttribute('aria-selected', 'true');

    resumo.focus();
    await user.keyboard('{ArrowRight}');

    expect(await screen.findByRole('tab', { name: 'Acessos' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  });

  it('mostra a lista de acessos com exportação acessível', async () => {
    renderDialog();
    const user = userEvent.setup();

    await user.click(await screen.findByRole('tab', { name: 'Acessos' }));

    expect(await screen.findByRole('button', { name: /exportar csv/i })).toBeEnabled();
    expect(screen.getByRole('table')).toBeInTheDocument();
  });

  it('não expõe a palavra-passe em lado nenhum', async () => {
    renderDialog();
    const user = userEvent.setup();

    await user.click(await screen.findByRole('tab', { name: 'Gestão' }));

    expect(screen.getByText(/não vê nem repõe palavras-passe/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/palavra-passe/i)).not.toBeInTheDocument();
  });
});
