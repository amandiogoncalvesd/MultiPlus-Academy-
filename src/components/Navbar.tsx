import React, { useEffect, useRef, useState } from 'react';
import { PageId } from '../types';
import { GraduationCap, LogIn, LayoutDashboard, LogOut, Menu, X, ChevronDown, User as UserIcon } from 'lucide-react';
import { useAuth } from './auth/AuthProvider';

interface NavbarProps {
  currentPage: PageId;
  setCurrentPage: (page: PageId) => void;
  onOpenSignUp: () => void;
}

const NAV_ITEMS: Array<{ id: PageId; label: string }> = [
  { id: 'courses', label: 'Programas' },
  { id: 'instructors', label: 'Formadora' },
  { id: 'about', label: 'A academia' },
  { id: 'contact', label: 'Contactos' },
];

export default function Navbar({ currentPage, setCurrentPage, onOpenSignUp }: NavbarProps) {
  const { signOut, user: currentUser } = useAuth();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isUserDropdownOpen, setIsUserDropdownOpen] = useState(false);
  const firstMobileLinkRef = useRef<HTMLButtonElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsMobileMenuOpen(false);
        setIsUserDropdownOpen(false);
      }
    };
    const onClickOutside = (event: MouseEvent) => {
      if (!userMenuRef.current?.contains(event.target as Node)) setIsUserDropdownOpen(false);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('mousedown', onClickOutside);
    document.body.style.overflow = isMobileMenuOpen ? 'hidden' : '';
    if (isMobileMenuOpen) window.setTimeout(() => firstMobileLinkRef.current?.focus(), 0);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('mousedown', onClickOutside);
      document.body.style.overflow = '';
    };
  }, [isMobileMenuOpen]);

  const closeMobile = () => setIsMobileMenuOpen(false);

  const navigateTo = (page: PageId) => {
    setCurrentPage(page);
    closeMobile();
    setIsUserDropdownOpen(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const portal = () => {
    if (!currentUser) return navigateTo('login');
    if (currentUser.role === 'ALUNO') navigateTo('student-dashboard');
    else if (currentUser.role === 'PROFESSOR') navigateTo('instructor-dashboard');
    else navigateTo('admin-dashboard');
  };

  const logout = async () => {
    await signOut().catch(() => undefined);
    navigateTo('home');
  };

  const isActive = (id: PageId) => currentPage === id;

  const logo = (
    <button
      type="button"
      onClick={() => navigateTo('home')}
      className="group flex items-center gap-2.5 rounded-lg py-1 pr-2"
      aria-label="MultiPlus Academy — página inicial"
    >
      <img
        src="/brand/multiplus-emblem.png"
        alt=""
        aria-hidden="true"
        width={40}
        height={40}
        className="h-10 w-10 object-contain"
      />
      <span className="hidden sm:block">
        <b className="block font-serif text-base font-semibold leading-none text-ink-900">MultiPlus</b>
        <small className="mt-1 block text-2xs font-semibold text-accent">Academia de Línguas</small>
      </span>
    </button>
  );

  return (
    <>
      <nav
        aria-label="Navegação principal"
        className={`fixed inset-x-0 top-0 z-[70] border-b bg-cream-200/95 backdrop-blur-md transition-colors duration-200 ${
          isScrolled ? 'border-border' : 'border-transparent'
        }`}
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {logo}

          <div className="hidden items-center gap-0.5 md:flex">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                aria-current={isActive(item.id) ? 'page' : undefined}
                className={`relative min-h-9 rounded-lg px-3 text-sm font-medium transition-colors ${
                  isActive(item.id) ? 'text-ink-900' : 'text-body/75 hover:text-ink-900'
                }`}
              >
                {item.label}
                {isActive(item.id) && (
                  <span className="absolute inset-x-3 -bottom-0.5 h-0.5 rounded-full bg-accent" aria-hidden="true" />
                )}
              </button>
            ))}
          </div>

          <div className="hidden items-center gap-2 md:flex">
            {currentUser ? (
              <div className="relative" ref={userMenuRef}>
                <button
                  type="button"
                  onClick={() => setIsUserDropdownOpen((open) => !open)}
                  aria-expanded={isUserDropdownOpen}
                  aria-haspopup="menu"
                  className="flex min-h-10 items-center gap-2 rounded-[10px] border border-border bg-white px-2.5 text-sm font-semibold text-ink-900 transition hover:border-border-strong"
                >
                  {currentUser.avatarUrl ? (
                    <img width={24} height={24} src={currentUser.avatarUrl} alt="" className="h-6 w-6 rounded-full object-cover" />
                  ) : (
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent text-2xs font-bold text-white">
                      {currentUser.firstName?.[0] || 'A'}
                    </span>
                  )}
                  <span className="max-w-[9rem] truncate">{currentUser.firstName}</span>
                  <ChevronDown size={14} className="text-muted-strong" aria-hidden="true" />
                </button>
                {isUserDropdownOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-56 overflow-hidden rounded-xl border border-border bg-white p-1.5 shadow-[0_16px_40px_-16px_rgba(16,24,39,0.3)]"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={portal}
                      className="flex min-h-10 w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm text-ink-900 hover:bg-cream-150"
                    >
                      <LayoutDashboard size={16} className="text-accent" aria-hidden="true" />
                      O meu painel
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => navigateTo('verify-certificate')}
                      className="flex min-h-10 w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm text-ink-900 hover:bg-cream-150"
                    >
                      <UserIcon size={16} className="text-muted-strong" aria-hidden="true" />
                      Verificar certificado
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={logout}
                      className="flex min-h-10 w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm text-danger-700 hover:bg-danger-soft"
                    >
                      <LogOut size={16} aria-hidden="true" />
                      Terminar sessão
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={portal}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-[10px] px-3 text-sm font-semibold text-ink-900 transition hover:bg-cream-150"
              >
                <LogIn size={16} aria-hidden="true" />
                Entrar
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                closeMobile();
                onOpenSignUp();
              }}
              className="mp-cta-gold min-h-10 px-4 text-sm"
            >
              Candidatar-me
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIsMobileMenuOpen((open) => !open)}
            className="-mr-2 inline-flex h-11 w-11 items-center justify-center rounded-lg text-ink-900 hover:bg-cream-150 md:hidden"
            aria-expanded={isMobileMenuOpen}
            aria-controls="mobile-navigation"
            aria-label={isMobileMenuOpen ? 'Fechar menu' : 'Abrir menu'}
          >
            {isMobileMenuOpen ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
          </button>
        </div>
      </nav>

      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-[60] md:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-ink-950/40"
            aria-label="Fechar menu"
            onClick={closeMobile}
          />
          <div
            id="mobile-navigation"
            role="dialog"
            aria-modal="true"
            aria-label="Menu de navegação"
            className="absolute inset-x-0 top-16 max-h-[calc(100dvh-4rem)] overflow-y-auto border-b border-border bg-cream-200 shadow-xl"
          >
            <div className="mx-auto max-w-6xl px-4 py-5">
              <div className="space-y-1">
                {[{ id: 'home' as PageId, label: 'Início' }, ...NAV_ITEMS].map((item, index) => (
                  <button
                    key={item.id}
                    ref={index === 0 ? firstMobileLinkRef : undefined}
                    type="button"
                    onClick={() => navigateTo(item.id)}
                    aria-current={isActive(item.id) ? 'page' : undefined}
                    className={`flex min-h-12 w-full items-center rounded-xl px-4 text-left text-base ${
                      isActive(item.id)
                        ? 'bg-cream-150 font-semibold text-ink-900'
                        : 'text-body hover:bg-cream-150/70 hover:text-ink-900'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <div className="mt-4 space-y-3 border-t border-border pt-4">
                <button type="button" onClick={() => { closeMobile(); onOpenSignUp(); }} className="mp-cta-gold w-full">
                  <GraduationCap size={18} aria-hidden="true" />
                  Candidatar-me
                </button>
                <button
                  type="button"
                  onClick={portal}
                  className="ledger-secondary w-full"
                >
                  {currentUser ? <LayoutDashboard size={16} aria-hidden="true" /> : <LogIn size={16} aria-hidden="true" />}
                  {currentUser ? 'O meu painel' : 'Entrar na plataforma'}
                </button>
                {currentUser && (
                  <button type="button" onClick={logout} className="min-h-11 w-full text-sm font-semibold text-danger-700">
                    Terminar sessão
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
