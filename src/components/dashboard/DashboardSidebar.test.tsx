import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { LayoutDashboard, MessageSquare, Settings } from 'lucide-react';
import DashboardSidebar from './DashboardSidebar';
import type { NavGroup } from './DashboardSidebar';
import DashboardShell from './DashboardShell';
import type { User } from '../../types';

/**
 * Os três painéis partilham este andaime, por isso é aqui que o comportamento
 * fica provado uma vez: a ligação que salta o menu, o `main` que recebe o foco,
 * a gaveta que se anuncia como diálogo só quando está aberta, e o item activo
 * dito a leitores de ecrã.
 */

// O jsdom não traz `matchMedia`; a barra lateral pergunta-lhe se está em ecrã largo.
beforeEach(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
      dispatchEvent: () => false,
    }),
  });
});

const user: User = {
  id: 'u1',
  email: 'ana@example.com',
  firstName: 'Ana',
  lastName: 'Silva',
  role: 'ALUNO',
  status: 'ACTIVE',
  streak: 0,
  longestStreak: 0,
  totalHoursLearned: 0,
};

const groups: NavGroup[] = [
  {
    label: 'Estudar',
    items: [
      { id: 'dashboard', label: 'Início', icon: LayoutDashboard },
      { id: 'messages', label: 'Mensagens', icon: MessageSquare, badge: 3 },
    ],
  },
  { label: 'Sistema', items: [{ id: 'settings', label: 'Preferências', icon: Settings }] },
];

function sidebar(overrides: Partial<Parameters<typeof DashboardSidebar>[0]> = {}) {
  return (
    <DashboardSidebar
      id="test-sidebar"
      label="Navegação"
      areaLabel="Área do aluno"
      groups={groups}
      activeId="dashboard"
      isOpen={false}
      user={user}
      onClose={vi.fn()}
      onNavigate={vi.fn()}
      onAccount={vi.fn()}
      onSignOut={vi.fn()}
      {...overrides}
    />
  );
}

describe('DashboardSidebar', () => {
  it('diz a leitores de ecrã onde está e quanto falta tratar', () => {
    render(sidebar({ isOpen: true }));

    const current = screen.getByRole('button', { name: 'Início' });
    expect(current).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('button', { name: /Preferências/ })).not.toHaveAttribute('aria-current');

    // O número sozinho não diz nada em voz alta.
    expect(screen.getByRole('button', { name: /Mensagens/ })).toHaveAccessibleName(/3\s*por tratar/);
  });

  it('esconde-se do teclado quando fechada no telemóvel', () => {
    const { container } = render(sidebar());
    const panel = container.querySelector('#test-sidebar') as HTMLElement;

    expect(panel).toHaveAttribute('inert');
    expect(panel).not.toHaveAttribute('role', 'dialog');
  });

  it('anuncia-se como diálogo modal quando aberta', () => {
    const { container } = render(sidebar({ isOpen: true }));
    const panel = container.querySelector('#test-sidebar') as HTMLElement;

    expect(panel).toHaveAttribute('role', 'dialog');
    expect(panel).toHaveAttribute('aria-modal', 'true');
    expect(panel).not.toHaveAttribute('inert');
  });

  it('navega e fecha o menu num só gesto', () => {
    const onNavigate = vi.fn();
    const onClose = vi.fn();
    render(sidebar({ isOpen: true, onNavigate, onClose }));

    fireEvent.click(screen.getByRole('button', { name: /Preferências/ }));

    expect(onNavigate).toHaveBeenCalledWith('settings');
    expect(onClose).toHaveBeenCalled();
  });

  it('fecha com Escape', () => {
    const onClose = vi.fn();
    render(sidebar({ isOpen: true, onClose }));

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(onClose).toHaveBeenCalled();
  });
});

describe('DashboardShell', () => {
  it('leva o foco ao conteúdo sem passar pelo menu', () => {
    render(
      <DashboardShell
        portalId="portal"
        mainId="conteudo"
        isDarkMode={false}
        sidebar={<nav aria-label="lateral" />}
        topbar={<header>topo</header>}
      >
        <p>conteúdo</p>
      </DashboardShell>,
    );

    const skip = screen.getByRole('link', { name: /Saltar para o conteúdo/i });
    expect(skip).toHaveAttribute('href', '#conteudo');

    const main = document.getElementById('conteudo') as HTMLElement;
    expect(main).toHaveAttribute('tabindex', '-1');
    expect(main).toHaveTextContent('conteúdo');
  });
});
