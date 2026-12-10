import { ReactNode } from 'react';

interface Props {
  sidebar: ReactNode;
  topbar: ReactNode;
  children: ReactNode;
  bottomNav?: ReactNode;
  isDark: boolean;
  highContrast: boolean;
}

export default function StudentShell({ sidebar, topbar, children, bottomNav, isDark, highContrast }: Props) {
  const surface = highContrast ? 'bg-black text-white' : isDark ? 'bg-ink-950 text-white' : 'bg-cream-200 text-ink-900';
  return (
    <div id="multiplus-student-lms-portal" className={`min-h-[100dvh] ${surface}`}>
      {sidebar}
      {/* 248px = largura real da sidebar; manter em sincronia com StudentSidebar. */}
      <div className="min-h-[100dvh] lg:pl-[248px]">
        <div className="flex min-h-[100dvh] min-w-0 flex-col">
          {topbar}
          <main
            id="student-main-content"
            tabIndex={-1}
            className="min-h-0 flex-1 overflow-y-auto px-4 py-5 pb-24 sm:px-7 sm:py-7 sm:pb-24 lg:pb-7 xl:px-10"
          >
            <div className="mx-auto w-full max-w-[1320px]">{children}</div>
          </main>
        </div>
      </div>
      {bottomNav}
    </div>
  );
}
