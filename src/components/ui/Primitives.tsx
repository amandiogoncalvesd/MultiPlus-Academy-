import React, { forwardRef, useId, useRef, useEffect } from 'react';
import { X } from 'lucide-react';

/* =========================================================================
   Primitivos de interface MultiPlus
   Botões, campos de formulário, badges e modal acessível.
   Todos os controlos têm o mesmo alvo de toque (44 px) e o mesmo foco visível.
   ========================================================================= */

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'gold' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

const base =
  'inline-flex items-center justify-center gap-2 font-semibold transition-colors duration-150 ' +
  'disabled:cursor-not-allowed disabled:opacity-55 select-none';

const variants: Record<ButtonVariant, string> = {
  primary:
    'bg-ink-900 text-white hover:bg-accent dark:bg-gold-400 dark:text-ink-900 dark:hover:bg-gold-200',
  secondary:
    'border border-border bg-transparent text-ink-900 hover:border-border-strong hover:bg-cream-150 ' +
    'dark:border-ink-700 dark:text-cream-100 dark:hover:bg-ink-800',
  ghost:
    'bg-transparent text-body hover:bg-cream-150 hover:text-ink-900 dark:text-cream-100/80 dark:hover:bg-ink-800 dark:hover:text-cream-100',
  gold: 'bg-accent text-white hover:bg-accent-strong',
  danger: 'bg-danger-700 text-white hover:bg-red-800',
};

const sizes: Record<ButtonSize, string> = {
  sm: 'min-h-9 rounded-lg px-3 text-sm',
  md: 'min-h-11 rounded-[10px] px-4 text-sm',
  lg: 'min-h-12 rounded-[10px] px-5 text-base',
};

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', loading = false, fullWidth = false, className = '', children, disabled, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={props.type ?? 'button'}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`${base} ${variants[variant]} ${sizes[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...props}
    >
      {loading && (
        <span
          aria-hidden="true"
          className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
        />
      )}
      {children}
    </button>
  );
});

/* ------------------------------------------------------------------ */

export interface FieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  hint?: string;
  error?: string;
  hideLabel?: boolean;
}

export const Field = forwardRef<HTMLInputElement, FieldProps>(function Field(
  { label, hint, error, hideLabel = false, id, className = '', ...props },
  ref,
) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const describedBy = [hint ? `${fieldId}-hint` : null, error ? `${fieldId}-error` : null]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="min-w-0">
      <label
        htmlFor={fieldId}
        className={hideLabel ? 'sr-only' : 'mb-1.5 block text-sm font-semibold text-ink-900 dark:text-cream-100'}
      >
        {label}
        {props.required && (
          <span className="ml-1 text-accent" aria-hidden="true">
            *
          </span>
        )}
      </label>
      <input
        ref={ref}
        id={fieldId}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        className={`ledger-input ${error ? 'border-danger-600' : ''} ${className}`}
        {...props}
      />
      {hint && !error && (
        <p id={`${fieldId}-hint`} className="mt-1.5 text-xs text-muted-strong">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${fieldId}-error`} className="mt-1.5 text-xs font-medium text-danger-700">
          {error}
        </p>
      )}
    </div>
  );
});

export interface TextAreaFieldProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  hint?: string;
  error?: string;
}

export const TextAreaField = forwardRef<HTMLTextAreaElement, TextAreaFieldProps>(function TextAreaField(
  { label, hint, error, id, className = '', ...props },
  ref,
) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  return (
    <div className="min-w-0">
      <label htmlFor={fieldId} className="mb-1.5 block text-sm font-semibold text-ink-900 dark:text-cream-100">
        {label}
        {props.required && (
          <span className="ml-1 text-accent" aria-hidden="true">
            *
          </span>
        )}
      </label>
      <textarea
        ref={ref}
        id={fieldId}
        aria-invalid={error ? true : undefined}
        aria-describedby={hint || error ? `${fieldId}-desc` : undefined}
        className={`ledger-input min-h-[112px] resize-y py-2.5 ${error ? 'border-danger-600' : ''} ${className}`}
        {...props}
      />
      {(hint || error) && (
        <p id={`${fieldId}-desc`} className={`mt-1.5 text-xs ${error ? 'font-medium text-danger-700' : 'text-muted-strong'}`}>
          {error ?? hint}
        </p>
      )}
    </div>
  );
});

/* ------------------------------------------------------------------ */

type BadgeTone = 'neutral' | 'gold' | 'success' | 'warning' | 'danger' | 'info';

const badgeTones: Record<BadgeTone, string> = {
  neutral: 'bg-cream-150 text-body border-border dark:bg-ink-800 dark:text-cream-100 dark:border-ink-700',
  gold: 'bg-[#FBF3E0] text-[#7C4E06] border-[#E8D3A6] dark:bg-[#2A2213] dark:text-gold-200 dark:border-[#3E3A1E]',
  success: 'bg-success-soft text-[#14532D] border-[#BBF7D0] dark:bg-[#0C2A1B] dark:text-[#A7F3C8] dark:border-[#14532D]',
  warning: 'bg-warning-soft text-[#7C2D12] border-[#FED7AA] dark:bg-[#2C1A0D] dark:text-[#FBD38D] dark:border-[#7C2D12]',
  danger: 'bg-danger-soft text-[#7F1D1D] border-[#FECACA] dark:bg-[#2C1213] dark:text-[#FCA5A5] dark:border-[#7F1D1D]',
  info: 'bg-info-soft text-[#1E3A8A] border-[#BFDBFE] dark:bg-[#101C33] dark:text-[#BFDBFE] dark:border-[#1E3A8A]',
};

export function Badge({
  tone = 'neutral',
  children,
  className = '',
}: {
  tone?: BadgeTone;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-[6px] border px-2 py-0.5 text-xs font-semibold ${badgeTones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

/* ------------------------------------------------------------------ */

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
  /** Rótulo visual opcional acima do título (ex.: "Admissão"). */
  eyebrow?: string;
}

/** Modal acessível: foco preso, Esc fecha, clique no fundo fecha, foco devolvido à origem. */
export function Modal({ open, onClose, title, description, children, footer, size = 'md', eyebrow }: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    document.body.style.overflow = 'hidden';

    const focusables = () =>
      Array.from(
        panelRef.current?.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])',
        ) ?? [],
      ).filter((element) => element.offsetParent !== null);

    window.setTimeout(() => focusables()[0]?.focus(), 0);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose();
        return;
      }
      if (event.key !== 'Tab') return;
      const items = focusables();
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
      previouslyFocused?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  const widths = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl' };

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center overflow-y-auto overscroll-contain p-0 sm:items-center sm:p-6">
      <div
        className="fixed inset-0 bg-ink-950/55 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        className={`relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-[0_24px_64px_-24px_rgba(16,24,39,0.45)] sm:rounded-3xl dark:bg-ink-900 ${widths[size]}`}
      >
        <header className="flex items-start justify-between gap-4 border-b border-border px-6 py-5 dark:border-ink-700">
          <div className="min-w-0">
            {eyebrow && <p className="mp-eyebrow mb-1.5">{eyebrow}</p>}
            <h2 id={titleId} className="font-serif text-xl font-semibold leading-snug text-ink-900 dark:text-cream-100">
              {title}
            </h2>
            {description && (
              <p id={descId} className="mt-1.5 text-sm leading-relaxed text-muted-strong">
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="-mr-1 -mt-1 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-muted-strong transition hover:bg-cream-150 hover:text-ink-900 dark:hover:bg-ink-800"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-5">{children}</div>
        {footer && <footer className="border-t border-border px-6 py-4 dark:border-ink-700">{footer}</footer>}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

/** Linha de definição: rótulo pequeno + valor. usada em fichas de programa. */
export function DefinitionItem({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-semibold text-muted-strong">{label}</dt>
      <dd className="mt-0.5 text-sm font-semibold text-ink-900 tabular dark:text-cream-100">{value}</dd>
    </div>
  );
}
