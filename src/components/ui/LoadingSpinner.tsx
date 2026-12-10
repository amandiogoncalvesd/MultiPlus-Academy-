import React from 'react';

interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  text?: string;
  /** Ocupa a altura disponível — útil como fallback de Suspense. */
  fullPage?: boolean;
}

export default function LoadingSpinner({ size = 'md', text = 'A carregar…', fullPage = false }: LoadingSpinnerProps) {
  const sizeMap = {
    sm: 'h-5 w-5 border-2',
    md: 'h-8 w-8 border-[3px]',
    lg: 'h-11 w-11 border-4',
  };

  return (
    <div
      className={`flex flex-col items-center justify-center gap-3 ${fullPage ? 'min-h-[60vh]' : 'py-16'}`}
      role="status"
      aria-live="polite"
    >
      <span
        aria-hidden="true"
        className={`${sizeMap[size]} animate-spin rounded-full border-border border-t-accent`}
      />
      {text && <p className="text-sm font-medium text-muted-strong">{text}</p>}
    </div>
  );
}
