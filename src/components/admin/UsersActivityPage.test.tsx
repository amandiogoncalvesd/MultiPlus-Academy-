import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ThemeProvider } from '../../contexts/ThemeContext';
import { ToastProvider } from '../ui/Toast';

/**
 * O observatório nunca pode parecer dados que não existem.
 *
 * Com zero acontecimentos, a página diz isso por palavras; quando a leitura
 * falha, mostra o motivo e um botão para repetir — não uma grelha de zeros.
 */

const getOverview = vi.fn();

vi.mock('../../services/supabase/analyticsService', () => ({
  analyticsService: {
    getOverview: (...args: unknown[]) => getOverview(...args),
  },
}));

const { default: UsersActivityPage } = await import('./UsersActivityPage');

const emptyOverview = {
  totals: {
    events: 0,
    sessions: 0,
    activeUsers: 0,
    pageViews: 0,
    lessonsOpened: 0,
    lessonsCompleted: 0,
    videoSeconds: 0,
    activeToday: 0,
    active7d: 0,
    registered: 14,
    newUsers: 0,
  },
  daily: [],
  roles: [{ role: 'ALUNO', users: 11, active: 0, sessions: 0 }],
  topUsers: [],
  hours: [],
  courses: [],
};

function renderPage() {
  return render(
    <ThemeProvider>
      <ToastProvider>
        <UsersActivityPage onOpenUser={() => undefined} onNavigate={() => undefined} />
      </ToastProvider>
    </ThemeProvider>,
  );
}

beforeEach(() => {
  getOverview.mockReset();
});

describe('UsersActivityPage', () => {
  it('diz que ainda não há acessos em vez de desenhar zeros', async () => {
    getOverview.mockResolvedValue(emptyOverview);

    renderPage();

    expect(
      await screen.findByText(/ainda não há acessos registados neste período/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/ainda não há cursos criados/i)).toBeInTheDocument();
    // As contas registadas são um facto, mesmo sem acessos.
    expect(screen.getByText('de 14 contas registadas')).toBeInTheDocument();
  });

  it('explica a falha e deixa repetir', async () => {
    getOverview.mockRejectedValueOnce({ message: 'Failed to fetch' });
    getOverview.mockResolvedValueOnce(emptyOverview);

    renderPage();

    const retry = await screen.findByRole('button', { name: /tentar novamente|repetir/i });
    expect(screen.getByText(/sem ligação ao servidor/i)).toBeInTheDocument();

    await userEvent.setup().click(retry);
    await waitFor(() => expect(getOverview).toHaveBeenCalledTimes(2));
  });

  it('pede o período escolhido ao servidor', async () => {
    getOverview.mockResolvedValue(emptyOverview);
    const user = userEvent.setup();

    renderPage();
    await screen.findByText(/actividade da academia/i);

    await user.click(screen.getByRole('button', { name: '7 dias' }));
    await waitFor(() => expect(getOverview).toHaveBeenCalledWith(7));
  });
});
