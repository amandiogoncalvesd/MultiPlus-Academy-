import { ReactNode } from 'react';

interface Props {
  sidebar: ReactNode;
  topbar: ReactNode;
  children: ReactNode;
  isDarkMode: boolean;
  highContrast: boolean;
}

export default function InstructorShell({ sidebar, topbar, children, isDarkMode, highContrast }: Props) {
  const surface = highContrast ? 'bg-black text-white' : isDarkMode ? 'bg-ink-950 text-white' : 'bg-cream-200 text-ink-900';
  return (
    <div id="multiplus-instructor-portal" className={`min-h-[100dvh] ${surface}`}>
      {sidebar}
      {/* 248px = largura da InstructorSidebar. */}
      <div className="min-h-[100dvh] lg:pl-[248px]">
        <div className="flex min-h-[100dvh] min-w-0 flex-col">
          {topbar}
          <main
            id="instructor-main-content"
            tabIndex={-1}
            className="min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-7 sm:py-7 xl:px-10"
          >
            <div className="mx-auto w-full max-w-[1320px]">{children}</div>
          </main>
        </div>
      </div>
    </div>
  );
}
