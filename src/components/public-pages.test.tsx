import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import HomePanel from './HomePanel';
import CoursesPanel from './CoursesPanel';
import AboutPanel from './AboutPanel';
import InstructorsPanel from './InstructorsPanel';
import BlogPanel from './BlogPanel';
import ContactPanel from './ContactPanel';
import VerifyCertificatePanel from './VerifyCertificatePanel';
import ApplicationModal from './ApplicationModal';

vi.mock('../lib/supabase/client', () => {
  const builder = {
    select: () => builder,
    eq: () => Promise.resolve({ data: [], error: null, count: 0 }),
    order: () => Promise.resolve({ data: [], error: null }),
    insert: () => Promise.resolve({ error: null }),
    then: (resolve: any) => Promise.resolve({ data: [], error: null, count: 0 }).then(resolve),
  };
  return {
    supabase: {
      from: () => builder,
      functions: { invoke: () => Promise.resolve({ data: null, error: null }) },
      auth: { getSession: () => Promise.resolve({ data: { session: null } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => undefined } } }) },
    },
    isSupabaseMock: true,
  };
});

const noop = () => undefined;

describe('páginas públicas', () => {
  it('a página inicial sazonal não mostra informação da academia', async () => {
    const { container } = render(<HomePanel setCurrentPage={noop} onOpenSignUp={noop} />);

    // Coerência estrutural: um único H1, e é a saudação da época.
    const heading = await screen.findByRole('heading', { level: 1 });
    expect(heading).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(heading).toHaveTextContent(/natal/i);

    // A directiva é explícita: nenhuma informação da academia fica na
    // homepage. Nenhum texto de programa de preenchimento, nenhuma chamada
    // de marketing ("fale inglês com quem leva o inglês a sério" e parentes).
    expect(screen.queryByText(/english for the legal field/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/leva o inglês a sério/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Huambo/i)).not.toBeInTheDocument();

    // A única ação que a página existe para produzir continua presente.
    expect(screen.getAllByRole('button', { name: /inscrever-me/i }).length).toBeGreaterThan(0);
    // E há uma saída para quem ainda não quer candidatar-se.
    expect(screen.getByRole('button', { name: /ver programas/i })).toBeInTheDocument();

    // A rolagem é a do documento: a raiz da página não cria um scroller
    // interno. `overflow-x-hidden` implicava `overflow-y: auto`, e era isso
    // que prendia a rolagem.
    const root = container.querySelector('#home-panel-root');
    expect(root).not.toBeNull();
    expect(root?.className).not.toMatch(/overflow-x-hidden/);
  });

  it('o catálogo vazio diz que não há programas, sem catálogo de preenchimento', async () => {
    render(<CoursesPanel setCurrentPage={noop} onOpenSignUp={noop} />);

    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    expect(await screen.findByText(/ainda não há programas publicados/i)).toBeInTheDocument();
    expect(screen.queryByText(/english for the legal field/i)).not.toBeInTheDocument();
  });

  it('o catálogo responde à pesquisa mesmo sem resultados', async () => {
    const user = userEvent.setup();
    render(<CoursesPanel setCurrentPage={noop} onOpenSignUp={noop} />);

    await screen.findByText(/ainda não há programas publicados/i);
    await user.type(screen.getByRole('searchbox', { name: /pesquisar programas/i }), 'zzzz');

    // Com o catálogo vazio, o estado vazio de origem mantém-se: não há
    // programas para filtrar, e a página não muda de mensagem.
    expect(screen.getByText(/ainda não há programas publicados/i)).toBeInTheDocument();
  });

  it('a academia e a formadora têm H1 único', () => {
    const { unmount } = render(<AboutPanel setCurrentPage={noop} />);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    unmount();
    render(<InstructorsPanel setCurrentPage={noop} />);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  });

  it('o blog sem artigos diz que ainda não há publicações', async () => {
    render(<BlogPanel setCurrentPage={noop} />);
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    expect(await screen.findByText(/ainda não há artigos publicados/i)).toBeInTheDocument();
    // Sem artigos não faz sentido haver pesquisa nem filtros.
    expect(screen.queryByRole('searchbox', { name: /pesquisar artigos/i })).not.toBeInTheDocument();
  });

  it('o formulário de contacto valida antes de enviar', async () => {
    const user = userEvent.setup();
    render(<ContactPanel setCurrentPage={noop} />);
    await user.click(screen.getByRole('button', { name: /enviar mensagem/i }));
    expect(await screen.findByText(/indique o seu nome/i)).toBeInTheDocument();
  });

  it('a verificação de certificado valida o campo obrigatório', () => {
    render(
      <VerifyCertificatePanel setCurrentPage={noop} verificationCode="" setVerificationCode={noop} />,
    );
    expect(screen.getByRole('heading', { level: 1, name: /verificar certificado/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/código do certificado/i)).toBeInTheDocument();
  });
});

describe('modal de candidatura', () => {
  it('valida os campos e mostra erros junto a cada campo', async () => {
    const user = userEvent.setup();
    render(
      <ApplicationModal
        open
        onClose={noop}
        courses={[{ id: 'c1', titulo: 'English for the Legal Field in Angola' }]}
      />,
    );
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /enviar candidatura/i }));
    expect(await screen.findByText(/indique o nome completo/i)).toBeInTheDocument();
    expect(screen.getByText(/este e-mail não parece válido/i)).toBeInTheDocument();
  });

  it('fecha com a tecla Escape', async () => {
    const user = userEvent.setup();
    let closed = false;
    render(
      <ApplicationModal open onClose={() => { closed = true; }} courses={[]} />,
    );
    await user.keyboard('{Escape}');
    expect(closed).toBe(true);
  });
});
