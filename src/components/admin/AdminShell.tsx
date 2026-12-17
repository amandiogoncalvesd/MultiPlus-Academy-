import { ReactNode } from 'react';

interface Props {
  sidebar: ReactNode;
  topbar: ReactNode;
  children: ReactNode;
  isDarkMode: boolean;
}

/**
 * Moldura do portal: barra lateral fixa, barra superior, conteúdo com scroll
 * próprio. Havia aqui um modo de alto contraste que nenhum botão ligava — três
 * ramos de estilo para um estado que nunca podia ser verdadeiro. Saiu.
 */
export default function AdminShell({ sidebar, topbar, children, isDarkMode }: Props) {
  return (
    <div
      id="multiplus-admin-portal"
      className={`min-h-[100dvh] ${isDarkMode ? 'bg-ink-950 text-white' : 'bg-cream-200 text-ink-900'}`}
    >
      {sidebar}
      <div className="min-h-[100dvh] lg:pl-[240px]">
        <div className="flex min-h-[100dvh] min-w-0 flex-col">
          {topbar}
          <main
            id="admin-main-content"
            tabIndex={-1}
            className="min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-7 sm:py-7 xl:px-10"
          >
            <div className="mx-auto w-full max-w-[1440px]">{children}</div>
          </main>
        </div>
      </div>
    </div>
  );
}
