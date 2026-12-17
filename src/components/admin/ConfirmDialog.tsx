import { useEffect, useRef, useState } from 'react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  busy?: boolean;
  danger?: boolean;
  /**
   * Quando indicado, o botão de confirmar só destranca depois de a pessoa
   * escrever exactamente este texto. Usa-se para acções irreversíveis: um
   * "tem a certeza?" gasta-se num clique distraído, escrever o e-mail de
   * quem vai ser apagado não se faz por engano.
   */
  requireText?: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export default function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  busy,
  danger,
  requireText,
  onCancel,
  onConfirm,
}: ConfirmDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const [typed, setTyped] = useState('');

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // Cada abertura começa vazia: o texto de uma confirmação anterior não pode
  // servir para a seguinte.
  useEffect(() => {
    if (!open) setTyped('');
  }, [open]);

  const matches = !requireText || typed.trim().toLowerCase() === requireText.trim().toLowerCase();

  return (
    <dialog
      ref={ref}
      onCancel={(event) => {
        event.preventDefault();
        onCancel();
      }}
      aria-labelledby="confirm-dialog-title"
      className="w-[min(440px,calc(100vw-2rem))] rounded-3xl border border-gray-150 bg-white p-0 text-ink-900 shadow-2xl backdrop:bg-slate-950/60 dark:border-ink-800 dark:bg-ink-900 dark:text-cream-100"
    >
      <div className="p-6">
        <h2 id="confirm-dialog-title" className="font-serif text-xl font-semibold">
          {title}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-neutral-500 dark:text-cream-200/75">
          {description}
        </p>

        {requireText && (
          <label className="mt-4 block">
            <span className="text-xs font-semibold text-ink-900 dark:text-cream-100">
              Escreva <strong className="font-mono">{requireText}</strong> para confirmar
            </span>
            <input
              type="text"
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
              autoComplete="off"
              spellCheck={false}
              className="ledger-input mt-1.5 font-mono text-sm"
              placeholder={requireText}
              aria-invalid={typed.length > 0 && !matches}
            />
          </label>
        )}

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            onClick={onCancel}
            disabled={busy}
            className="min-h-11 rounded-xl border border-gray-250 px-4 text-xs font-mono font-bold uppercase dark:border-ink-800"
          >
            Cancelar
          </button>
          <button
            onClick={onConfirm}
            disabled={busy || !matches}
            className={`min-h-11 rounded-xl px-4 text-xs font-mono font-bold uppercase ${
              danger
                ? 'bg-rose-600 text-white'
                : 'bg-ink-900 text-white dark:bg-gold-600 dark:text-ink-900'
            } disabled:opacity-50`}
          >
            {busy ? 'A processar…' : confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}
