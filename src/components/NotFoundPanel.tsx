import { ArrowLeft, Compass, LifeBuoy } from 'lucide-react';
import { PageId } from '../types';

interface NotFoundPanelProps {
  setCurrentPage: (page: PageId) => void;
}

/**
 * Endereço que não existe.
 *
 * Antes, qualquer caminho desconhecido caía na página inicial sem explicação —
 * quem seguia um link antigo pensava que o site estava avariado. Esta página diz
 * o que se passou e dá por onde continuar.
 */
export default function NotFoundPanel({ setCurrentPage }: NotFoundPanelProps) {
  return (
    <section
      aria-labelledby="nao-encontrada-titulo"
      className="mx-auto flex min-h-[calc(100dvh-64px)] w-full max-w-3xl flex-col items-center justify-center px-4 py-16 text-center"
    >
      <span className="mp-eyebrow">Erro 404</span>
      <h1
        id="nao-encontrada-titulo"
        className="mt-3 font-serif text-3xl font-semibold text-ink-900 dark:text-cream-100 sm:text-4xl"
      >
        Esta página já não existe
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-body dark:text-cream-100/70">
        O endereço pode ter mudado de nome ou o link que seguiu está incompleto. Nada se perdeu da
        sua conta — escolha por onde continuar.
      </p>

      <div className="mt-7 flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row">
        <button
          type="button"
          onClick={() => setCurrentPage('home')}
          className="inline-flex items-center justify-center gap-2 rounded-xl border-0 bg-ink-900 px-5 py-2.5 text-sm font-semibold text-cream-100 transition-colors hover:bg-ink-800 cursor-pointer"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Ir para a página inicial
        </button>
        <button
          type="button"
          onClick={() => setCurrentPage('courses')}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-250 bg-transparent px-5 py-2.5 text-sm font-semibold text-ink-900 transition-colors hover:bg-cream-200 dark:border-ink-800 dark:text-cream-100 dark:hover:bg-ink-900 cursor-pointer"
        >
          <Compass size={16} aria-hidden="true" />
          Ver os programas
        </button>
        <button
          type="button"
          onClick={() => setCurrentPage('contact')}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-250 bg-transparent px-5 py-2.5 text-sm font-semibold text-ink-900 transition-colors hover:bg-cream-200 dark:border-ink-800 dark:text-cream-100 dark:hover:bg-ink-900 cursor-pointer"
        >
          <LifeBuoy size={16} aria-hidden="true" />
          Falar com a academia
        </button>
      </div>
    </section>
  );
}
