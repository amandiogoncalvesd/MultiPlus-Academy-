import React from 'react';
import { AlertTriangle, Inbox, Loader2, RefreshCw } from 'lucide-react';

/* =========================================================================
   Estados de interface — carregando · vazio · erro
   Toda a vista que lê dados remotos deve usar um destes três, nesta ordem.
   ========================================================================= */

/** Bloco de forma: imita a silhueta do conteúdo real para evitar saltos. */
export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`mp-skeleton ${className}`} aria-hidden="true" />;
}

export function SkeletonText({ lines = 3, className = '' }: { lines?: number; className?: string }) {
  return (
    <div className={`space-y-2 ${className}`} aria-hidden="true">
      {Array.from({ length: lines }).map((_, index) => (
        <Skeleton key={index} className={`h-3 ${index === lines - 1 ? 'w-2/3' : 'w-full'}`} />
      ))}
    </div>
  );
}

/** Lista de cartões em carregamento — a forma de uma grelha de cursos, aulas, etc. */
export function SkeletonCards({ count = 3, className = '' }: { count?: number; className?: string }) {
  return (
    <div className={`grid gap-4 sm:grid-cols-2 lg:grid-cols-3 ${className}`} aria-hidden="true">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="mp-card p-5">
          <Skeleton className="mb-4 aspect-[16/10] w-full" />
          <Skeleton className="mb-2 h-4 w-3/4" />
          <SkeletonText lines={2} />
          <div className="mt-5 flex gap-2">
            <Skeleton className="h-9 w-24" />
            <Skeleton className="h-9 w-20" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Linhas de tabela/listas em carregamento. */
export function SkeletonRows({ count = 5, className = '' }: { count?: number; className?: string }) {
  return (
    <div className={`space-y-2 ${className}`} aria-hidden="true">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="flex items-center gap-4 rounded-xl border border-border/60 bg-white p-4 dark:bg-ink-900">
          <Skeleton className="h-10 w-10 shrink-0 rounded-full" />
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-3.5 w-1/3" />
            <Skeleton className="h-3 w-1/2" />
          </div>
          <Skeleton className="hidden h-8 w-20 sm:block" />
        </div>
      ))}
    </div>
  );
}

/** Anúncio acessível de carregamento (uma vez por vista, não por bloco). */
export function LoadingAnnouncement({ label = 'A carregar…' }: { label?: string }) {
  return (
    <span role="status" aria-live="polite" className="sr-only">
      {label}
    </span>
  );
}

export function Spinner({ className = 'h-4 w-4' }: { className?: string }) {
  return <Loader2 className={`animate-spin ${className}`} aria-hidden="true" />;
}

interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

/** Vazio real: explica o que falta e oferece o próximo passo. */
export function EmptyState({ title, description, icon, action, className = '' }: EmptyStateProps) {
  return (
    <div className={`flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-cream-200/60 px-6 py-12 text-center dark:border-ink-700 dark:bg-ink-900/40 ${className}`}>
      <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-cream-150 text-muted-strong dark:bg-ink-800">
        {icon ?? <Inbox size={22} aria-hidden="true" />}
      </span>
      <h3 className="font-serif text-lg font-semibold text-ink-900 dark:text-cream-100">{title}</h3>
      {description && <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-strong">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

interface ErrorStateProps {
  title?: string;
  description?: string;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
}

/** Erro recuperável: o que falhou e como tentar de novo. Nunca culpa o utilizador. */
export function ErrorState({
  title = 'Não foi possível carregar estes dados',
  description = 'Verifique a ligação à internet e tente novamente.',
  onRetry,
  retryLabel = 'Tentar novamente',
  className = '',
}: ErrorStateProps) {
  return (
    <div role="alert" className={`rounded-2xl border border-danger-700/20 bg-danger-soft px-6 py-8 text-center ${className}`}>
      <span className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-white text-danger-700">
        <AlertTriangle size={20} aria-hidden="true" />
      </span>
      <h3 className="font-serif text-lg font-semibold text-ink-900">{title}</h3>
      <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-body/80">{description}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl border border-ink-900/15 bg-white px-4 text-sm font-semibold text-ink-900 transition hover:border-ink-900/30 hover:bg-cream-150"
        >
          <RefreshCw size={15} aria-hidden="true" />
          {retryLabel}
        </button>
      )}
    </div>
  );
}

/** Erro local e curto — para uma secção dentro de uma página que continua utilizável. */
export function InlineError({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border border-danger-700/20 bg-danger-soft px-4 py-3 text-sm text-danger-700">
      <AlertTriangle size={16} aria-hidden="true" />
      <span className="min-w-0 flex-1">{message}</span>
      {onRetry && (
        <button type="button" onClick={onRetry} className="min-h-9 rounded-lg px-2.5 text-sm font-semibold underline underline-offset-2 hover:no-underline">
          Tentar novamente
        </button>
      )}
    </div>
  );
}
