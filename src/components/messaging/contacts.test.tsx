import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ChatSidebar } from './ChatSidebar';
import NewConversationModal from './NewConversationModal';
import type { ChatPartner } from '../../types/chat.types';

/**
 * O pedido do professor: na tela de conversa tem de estar à vista quem se pode
 * contactar, não só quem já escreveu. Estes testes fixam isso — e o
 * agrupamento por papel, que é o que evita uma lista de 200 nomes sem forma.
 */

const parceiro: ChatPartner = {
  id: 'p-1',
  email: 'ernani@exemplo.ao',
  nome_completo: 'Ernani Morguier',
  role: 'ALUNO',
  unreadCount: 2,
};

const contactos: React.ComponentProps<typeof ChatSidebar>['contacts'] = [
  {
    id: 'p-1',
    email: 'ernani@exemplo.ao',
    nome_completo: 'Ernani Morguier',
    role: 'ALUNO',
    foto_perfil: null,
    turmas: ['Direito — Turma A'],
  },
  {
    id: 'p-2',
    email: 'esmeralda@exemplo.ao',
    nome_completo: 'Esmeralda Bruno',
    role: 'PROFESSOR',
    foto_perfil: null,
    turmas: ['Direito — Turma A'],
  },
  {
    id: 'p-3',
    email: 'direccao@exemplo.ao',
    nome_completo: 'Administrador Central',
    role: 'ADMIN',
    foto_perfil: null,
    turmas: [],
  },
];

function sidebar(overrides: Partial<React.ComponentProps<typeof ChatSidebar>> = {}) {
  return render(
    <ChatSidebar
      partners={[parceiro]}
      activePartner={null}
      onSelectPartner={vi.fn()}
      onShowNewModal={vi.fn()}
      onShowBulkModal={vi.fn()}
      searchQuery=""
      onSearchChange={vi.fn()}
      loading={false}
      role="ALUNO"
      currentUserId="aluno-1"
      contacts={contactos}
      onSelectContact={vi.fn()}
      {...overrides}
    />,
  );
}

describe('ChatSidebar — contactos à vista', () => {
  it('mostra quem se pode contactar e não repete quem já tem conversa', () => {
    sidebar();

    const bloco = screen.getByRole('heading', { name: /pode escrever a/i }).closest('div')!;
    expect(within(bloco).getByText('Esmeralda Bruno')).toBeInTheDocument();
    expect(within(bloco).getByText('Administrador Central')).toBeInTheDocument();
    // Ernani já é uma conversa: conta uma vez, na lista de conversas.
    expect(within(bloco).queryByText('Ernani Morguier')).not.toBeInTheDocument();
    expect(screen.getAllByText('Ernani Morguier')).toHaveLength(1);
  });

  it('diz o papel e a turma de cada contacto', () => {
    sidebar();
    expect(screen.getByText('Professor · Direito — Turma A')).toBeInTheDocument();
    expect(screen.getByText('Administração')).toBeInTheDocument();
  });

  it('clicar num contacto abre a conversa com ele', async () => {
    const onSelectContact = vi.fn();
    sidebar({ onSelectContact });

    await userEvent.click(screen.getByRole('button', { name: /esmeralda bruno/i }));

    expect(onSelectContact).toHaveBeenCalledTimes(1);
    expect(onSelectContact.mock.calls[0][0]).toMatchObject({ id: 'p-2' });
  });

  it('a pesquisa filtra conversas e contactos ao mesmo tempo', () => {
    sidebar({ searchQuery: 'esmeralda' });

    expect(screen.getByText('Esmeralda Bruno')).toBeInTheDocument();
    expect(screen.queryByText('Administrador Central')).not.toBeInTheDocument();
    expect(screen.queryByText('Ernani Morguier')).not.toBeInTheDocument();
  });

  it('o envio em massa é só da administração', () => {
    sidebar();
    expect(screen.queryByRole('button', { name: /envio em massa/i })).not.toBeInTheDocument();
  });

  it('a administração vê o botão de envio em massa', () => {
    sidebar({ role: 'ADMIN' });
    expect(screen.getByRole('button', { name: /envio em massa/i })).toBeInTheDocument();
  });
});

describe('NewConversationModal — agrupado por papel', () => {
  it('separa administração, professores e alunos, com contagem', () => {
    render(
      <NewConversationModal
        contacts={contactos}
        role="PROFESSOR"
        onClose={vi.fn()}
        onSelect={vi.fn()}
      />,
    );

    for (const [papel, conta] of [
      ['Administração', '(1)'],
      ['Professor', '(1)'],
      ['Aluno', '(1)'],
    ] as const) {
      const titulo = screen.getByRole('heading', { name: new RegExp(`^${papel}`, 'i') });
      expect(titulo.textContent).toContain(papel);
      expect(titulo.textContent).toContain(conta);
    }
  });

  it('diz quantas pessoas estão ao alcance', () => {
    render(
      <NewConversationModal contacts={contactos} role="ALUNO" onClose={vi.fn()} onSelect={vi.fn()} />,
    );
    expect(screen.getByText('3 pessoas ao seu alcance')).toBeInTheDocument();
  });

  it('pesquisa pela turma, não só pelo nome', async () => {
    render(
      <NewConversationModal contacts={contactos} role="ALUNO" onClose={vi.fn()} onSelect={vi.fn()} />,
    );

    await userEvent.type(screen.getByLabelText(/pesquisar contacto/i), 'turma a');

    expect(screen.getByText('Esmeralda Bruno')).toBeInTheDocument();
    expect(screen.queryByText('Administrador Central')).not.toBeInTheDocument();
  });

  it('sem contactos, explica o alcance de cada papel em vez de ficar vazio', () => {
    render(<NewConversationModal contacts={[]} role="ALUNO" onClose={vi.fn()} onSelect={vi.fn()} />);

    expect(screen.getByText('Ainda não tem a quem escrever.')).toBeInTheDocument();
    expect(screen.getByText(/colegas da sua turma/i)).toBeInTheDocument();
  });
});
