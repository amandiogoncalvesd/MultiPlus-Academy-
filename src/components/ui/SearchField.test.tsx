import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { SearchField } from './SearchField';

function setup(props: Partial<React.ComponentProps<typeof SearchField>> = {}) {
  const onChange = vi.fn();
  const user = userEvent.setup();

  const utils = render(
    <SearchField label="Pesquisar programas" value="" onChange={onChange} {...props} />,
  );

  return { ...utils, onChange, user };
}

describe('SearchField', () => {
  it('expõe o campo pelo nome que o utilizador lê', () => {
    setup();
    expect(screen.getByRole('searchbox', { name: /pesquisar programas/i })).toBeInTheDocument();
  });

  it('chama onChange a cada tecla', async () => {
    const { onChange, user } = setup();
    await user.type(screen.getByRole('searchbox'), 'inglês');
    expect(onChange).toHaveBeenCalledTimes(6);
  });

  it('mostra o atalho quando o campo está vazio', () => {
    setup();
    expect(screen.getByText(/⌘ K|Ctrl K/)).toBeInTheDocument();
  });

  it('o atalho funciona mesmo: foca o campo', async () => {
    const { user } = setup();
    const field = screen.getByRole('searchbox');

    // O atalho é global; não deve depender de o campo já ter foco.
    expect(field).not.toHaveFocus();
    await user.keyboard('{Control>}k{/Control}');
    expect(field).toHaveFocus();
  });

  it('esconde o atalho e mostra limpar quando há texto', async () => {
    setup({ value: 'inglês' });
    expect(screen.queryByText(/⌘ K|Ctrl K/)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /limpar pesquisa/i })).toBeInTheDocument();
  });

  it('limpar devolve string vazia', async () => {
    const { onChange, user } = setup({ value: 'inglês' });
    await user.click(screen.getByRole('button', { name: /limpar pesquisa/i }));
    expect(onChange).toHaveBeenCalledWith('');
  });

  it('pode dispensar o atalho', () => {
    setup({ shortcut: false });
    expect(screen.queryByText(/⌘ K|Ctrl K/)).not.toBeInTheDocument();
  });
});
