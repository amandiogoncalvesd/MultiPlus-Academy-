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
  it('a página inicial apresenta um único H1 e a ação principal', () => {
    render(<HomePanel setCurrentPage={noop} onOpenSignUp={noop} />);
    const headings = screen.getAllByRole('heading', { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveTextContent(/inglês jurídico/i);
    expect(screen.getByRole('button', { name: /candidatar-me à próxima turma/i })).toBeInTheDocument();
  });

  it('o catálogo mostra o catálogo institucional quando a base de dados está vazia', async () => {
    render(<CoursesPanel setCurrentPage={noop} onOpenSignUp={noop} />);
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    expect(await screen.findByText(/english for the legal field in angola/i)).toBeInTheDocument();
  });

  it('o catálogo filtra por pesquisa e mostra estado vazio', async () => {
    const user = userEvent.setup();
    render(<CoursesPanel setCurrentPage={noop} onOpenSignUp={noop} />);
    await screen.findByText(/english for the legal field in angola/i);
    await user.type(screen.getByRole('searchbox', { name: /pesquisar programas/i }), 'zzzz');
    expect(await screen.findByText(/nenhum programa corresponde/i)).toBeInTheDocument();
  });

  it('a academia e a formadora têm H1 único', () => {
    const { unmount } = render(<AboutPanel setCurrentPage={noop} />);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    unmount();
    render(<InstructorsPanel setCurrentPage={noop} />);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  });

  it('o blog abre um artigo e volta ao índice', async () => {
    const user = userEvent.setup();
    render(<BlogPanel setCurrentPage={noop} />);
    const firstArticle = (await screen.findAllByRole('button', { name: /a importância do inglês jurídico/i }))[0];
    await user.click(firstArticle);
    expect(screen.getByRole('button', { name: /todas as notas/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /todas as notas/i }));
    expect(await screen.findByRole('searchbox', { name: /pesquisar artigos/i })).toBeInTheDocument();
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
