import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { ThemeProvider } from '../../contexts/ThemeContext';
import { ToastProvider } from '../ui/Toast';

/**
 * Auditoria de acessibilidade do observatório de actividade.
 *
 * A regra da casa trata acessibilidade como defeito, não como estilo: um painel
 * de gestão que só se lê com o rato — ou que depende da cor — exclui quem tem de
 * o usar. `axe-core` corre sobre o DOM real (sem browser, sem cálculo de
 * layout); o contraste fica revisto à mão no código.
 */

const getOverview = vi.fn();

vi.mock('../../services/supabase/analyticsService', () => ({
  analyticsService: {
    getOverview: (...args: unknown[]) => getOverview(...args),
  },
}));

const { default: UsersActivityPage } = await import('./UsersActivityPage');

async function violationsOf(node: HTMLElement) {
  const results = await axe.run(node, {
    rules: { 'color-contrast': { enabled: false } },
  });
  return results.violations.map((violation) => `${violation.id}: ${violation.help}`);
}

const overview = {
  totals: {
    events: 12,
    sessions: 4,
    activeUsers: 3,
    pageViews: 30,
    lessonsOpened: 2,
    lessonsCompleted: 1,
    videoSeconds: 600,
    activeToday: 1,
    active7d: 2,
    registered: 14,
    newUsers: 0,
  },
  daily: [
    { day: '2026-12-05', sessions: 2, users: 2 },
    { day: '2026-12-06', sessions: 2, users: 1 },
  ],
  roles: [
    { role: 'ALUNO', users: 11, active: 2, sessions: 3 },
    { role: 'ADMIN', users: 1, active: 1, sessions: 1 },
  ],
  topUsers: [
    {
      userId: 'u1',
      name: 'Ana Silva',
      role: 'ALUNO',
      sessions: 3,
      pageViews: 20,
      lessons: 2,
      videoSeconds: 600,
      lastSeen: '2026-12-06T10:00:00Z',
    },
  ],
  hours: [
    { hour: 8, count: 2 },
    { hour: 20, count: 5 },
  ],
  courses: [
    {
      courseId: 'c1',
      title: 'Inglês jurídico',
      status: 'PUBLISHED',
      students: 3,
      lessons: 4,
      lessonsCompleted: 1,
      averageProgress: 35,
    },
  ],
};

beforeEach(() => {
  getOverview.mockReset();
  getOverview.mockResolvedValue(overview);
});

describe('acessibilidade do observatório', () => {
  it('não tem violações com dados', async () => {
    const { container } = render(
      <ThemeProvider>
        <ToastProvider>
          <UsersActivityPage onOpenUser={() => undefined} onNavigate={() => undefined} />
        </ToastProvider>
      </ThemeProvider>,
    );

    await screen.findByText(/actividade da academia/i);
    expect(await violationsOf(container)).toEqual([]);
  });

  it('não tem violações no estado vazio', async () => {
    getOverview.mockResolvedValue({
      ...overview,
      totals: { ...overview.totals, events: 0, sessions: 0, pageViews: 0 },
      daily: [],
      topUsers: [],
      hours: [],
      courses: [],
    });

    const { container } = render(
      <ThemeProvider>
        <ToastProvider>
          <UsersActivityPage onOpenUser={() => undefined} onNavigate={() => undefined} />
        </ToastProvider>
      </ThemeProvider>,
    );

    await screen.findByText(/ainda não há acessos registados/i);
    expect(await violationsOf(container)).toEqual([]);
  });

  it('o período é escolhido por teclado e anuncia o estado', async () => {
    const user = userEvent.setup();
    render(
      <ThemeProvider>
        <ToastProvider>
          <UsersActivityPage onOpenUser={() => undefined} onNavigate={() => undefined} />
        </ToastProvider>
      </ThemeProvider>,
    );

    const seven = await screen.findByRole('button', { name: '7 dias' });
    expect(seven).toHaveAttribute('aria-pressed', 'false');
    seven.focus();
    await user.keyboard('{Enter}');
    expect(seven).toHaveAttribute('aria-pressed', 'true');
  });
});
