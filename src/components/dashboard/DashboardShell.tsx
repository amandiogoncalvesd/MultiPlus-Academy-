import { ReactNode } from 'react';

interface Props {
  /** Id do contentor do painel — `multiplus-admin-portal`, `multiplus-student-lms-portal`. */
  portalId: string;
  /** Id do `<main>`, alvo do atalho de teclado. */
  mainId: string;
  sidebar: ReactNode;
  topbar: ReactNode;
  children: ReactNode;
  /** Navegação inferior de telemóvel — só o painel do aluno a tem. */
  bottomNav?: ReactNode;
  isDarkMode: boolean;
  /** 1320px nos painéis de aluno e professor, 1440px na administração. */
  contentWidth?: 'standard' | 'wide';
  /**
   * `scroll` (por omissão): a página cresce e rola dentro do `<main>`.
   * `fill`: a página ocupa a altura toda e gere o próprio scroll — é o que as
   * mensagens precisam, senão o chat ficava com uma barra de rolagem dentro de
   * outra e um campo de escrita a fugir para fora do ecrã.
   */
  contentMode?: 'scroll' | 'fill';
}

/**
 * O andaime dos três painéis.
 *
 * Existiam quatro: `AdminShell`, `StudentShell`, `InstructorShell` e um
 * `DashboardShell` que só a página de demonstração usava. Diferiam na largura da
 * coluna (240 contra 248), no padding inferior, na existência de scroll contido
 * e no tratamento do alto contraste. Esta é a versão da administração — a única
 * com o conteúdo a rolar dentro do `<main>` em vez de arrastar a página inteira,
 * e a única que devolvia o foco ao conteúdo por `tabIndex`.
 *
 * `lg:pl-[248px]` é escrito à mão porque o Tailwind lê o código: uma classe
 * montada por concatenação não é gerada. 248 é `SIDEBAR_WIDTH` em
 * `DashboardSidebar.tsx`; mudar um obriga a mudar o outro, e é por isso que
 * ambos os números têm comentário.
 */
export default function DashboardShell({
  portalId,
  mainId,
  sidebar,
  topbar,
  children,
  bottomNav,
  isDarkMode,
  contentWidth = 'standard',
  contentMode = 'scroll',
}: Props) {
  const fills = contentMode === 'fill';
  return (
    <div id={portalId} className={`min-h-[100dvh] ${isDarkMode ? 'bg-ink-950 text-white' : 'bg-cream-200 text-ink-900'}`}>
      <a
        href={`#${mainId}`}
        className="sr-only rounded-lg bg-ink-900 px-4 py-2 text-sm font-semibold text-white focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-[100] dark:bg-gold-400 dark:text-ink-900"
      >
        Saltar para o conteúdo
      </a>

      {sidebar}

      <div className="min-h-[100dvh] lg:pl-[248px]">
        <div className="flex min-h-[100dvh] min-w-0 flex-col">
          {topbar}
          <main
            id={mainId}
            tabIndex={-1}
            className={`min-h-0 flex-1 px-4 py-5 sm:px-7 sm:py-7 xl:px-10 ${
              fills ? 'overflow-hidden' : 'overflow-y-auto'
            } ${bottomNav ? 'pb-24 lg:pb-7' : ''}`}
          >
            <div
              className={`mx-auto w-full ${contentWidth === 'wide' ? 'max-w-[1440px]' : 'max-w-[1320px]'} ${
                fills ? 'h-full min-h-0' : ''
              }`}
            >
              {children}
            </div>
          </main>
        </div>
      </div>

      {bottomNav}
    </div>
  );
}
