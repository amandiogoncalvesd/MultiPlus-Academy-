import { beforeAll, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import ConfirmDialog from './ConfirmDialog';

/**
 * A confirmação por escrita existe para acções irreversíveis. O que se testa
 * é a única coisa que ela promete: sem o texto certo, não se apaga nada.
 */

// O jsdom não implementa `<dialog>` modal. Os testes só precisam que o
// elemento fique visível — o comportamento nativo é do browser.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.open = false;
  };
});

function setup(props: Partial<React.ComponentProps<typeof ConfirmDialog>> = {}) {
  const onConfirm = vi.fn();
  const onCancel = vi.fn();

  render(
    <ConfirmDialog
      open
      title="Apagar conta em definitivo?"
      description="Esta acção não se desfaz."
      confirmLabel="Apagar conta"
      requireText="aluna@exemplo.ao"
      onCancel={onCancel}
      onConfirm={onConfirm}
      {...props}
    />,
  );

  return { onConfirm, onCancel };
}

describe('ConfirmDialog com confirmação por escrita', () => {
  it('começa trancado', () => {
    setup();
    expect(screen.getByRole('button', { name: /apagar conta/i })).toBeDisabled();
  });

  it('só destranca com o texto exacto', () => {
    setup();
    const confirm = screen.getByRole('button', { name: /apagar conta/i });
    const input = screen.getByPlaceholderText('aluna@exemplo.ao');

    fireEvent.change(input, { target: { value: 'aluna@exemplo' } });
    expect(confirm).toBeDisabled();

    fireEvent.change(input, { target: { value: 'aluna@exemplo.ao' } });
    expect(confirm).toBeEnabled();
  });

  it('aceita o texto com maiúsculas e espaços à volta', () => {
    setup();
    fireEvent.change(screen.getByPlaceholderText('aluna@exemplo.ao'), {
      target: { value: '  ALUNA@Exemplo.AO ' },
    });
    expect(screen.getByRole('button', { name: /apagar conta/i })).toBeEnabled();
  });

  it('sem `requireText` confirma directamente — é o diálogo de sempre', () => {
    setup({ requireText: undefined });
    expect(screen.getByRole('button', { name: /apagar conta/i })).toBeEnabled();
  });
});
