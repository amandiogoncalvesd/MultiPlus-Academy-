import { useEffect, useState } from 'react';
import { PageId } from '../types';
import { isChristmasSeason } from '../components/season/useChristmas';

/* =========================================================================
   Router mínimo para a SPA: URLs reais, botão voltar e recarregamento.
   Sem dependências. Se o projeto adotar react-router, este ficheiro é o
   único ponto a substituir.
   ========================================================================= */

export const ROUTES: Record<PageId, string> = {
  home: '/',
  about: '/academia',
  courses: '/programas',
  instructors: '/formadora',
  blog: '/blog',
  contact: '/contactos',
  login: '/entrar',
  register: '/registar',
  'verify-certificate': '/verificar-certificado',
  account: '/conta',
  'student-dashboard': '/aluno',
  'instructor-dashboard': '/professor',
  'admin-dashboard': '/admin',
  messages: '/mensagens',
  'not-found': '/404',
};

const PATH_TO_PAGE: Record<string, PageId> = Object.entries(ROUTES).reduce(
  (accumulator, [page, path]) => ({ ...accumulator, [path]: page as PageId }),
  {} as Record<string, PageId>,
);

/**
 * Título do documento. Na página inicial muda com a época: entre 12 de
 * dezembro e 15 de janeiro o separador do browser também deseja Bom Natal —
 * é a primeira coisa que se vê, e uma página natalícia com o título de sempre
 * perde o efeito antes de abrir.
 */
export function pageTitle(page: PageId, now: Date = new Date()): string {
  if (page === 'home' && isChristmasSeason(now)) return 'Feliz Natal — MultiPlus Academy';
  return PAGE_TITLES[page] ?? PAGE_TITLES.home;
}

export const PAGE_TITLES: Record<PageId, string> = {
  home: 'MultiPlus Academy — Academia de inglês no Huambo',
  about: 'A academia — MultiPlus Academy',
  courses: 'Programas — MultiPlus Academy',
  instructors: 'Formadora — MultiPlus Academy',
  blog: 'Notas e artigos — MultiPlus Academy',
  contact: 'Contactos — MultiPlus Academy',
  login: 'Entrar — MultiPlus Academy',
  register: 'Criar conta — MultiPlus Academy',
  'verify-certificate': 'Verificar certificado — MultiPlus Academy',
  account: 'A minha conta — MultiPlus Academy',
  'student-dashboard': 'Painel do aluno — MultiPlus Academy',
  'instructor-dashboard': 'Painel do professor — MultiPlus Academy',
  'admin-dashboard': 'Administração — MultiPlus Academy',
  messages: 'Mensagens — MultiPlus Academy',
  'not-found': 'Página não encontrada — MultiPlus Academy',
};

function normalize(pathname: string): string {
  const clean = pathname.replace(/\/+$/, '');
  return clean === '' ? '/' : clean;
}

export function pageFromLocation(): PageId {
  const normalized = normalize(window.location.pathname);
  // Um endereço que não existe tem de dizer isso, não fingir que é a página
  // inicial: quem chega a um link antigo precisa de saber que o link mudou.
  return PATH_TO_PAGE[normalized] ?? 'not-found';
}

export function pathForPage(page: PageId): string {
  return ROUTES[page] ?? '/';
}

/** Navega programaticamente e mantém o histórico do browser coerente. */
export function goToPage(page: PageId, options: { replace?: boolean } = {}) {
  const path = pathForPage(page);
  if (normalize(window.location.pathname) === normalize(path)) {
    window.scrollTo({ top: 0, behavior: 'auto' });
    return;
  }
  if (options.replace) window.history.replaceState({ page }, '', path);
  else window.history.pushState({ page }, '', path);
  window.dispatchEvent(new PopStateEvent('popstate'));
}

export function usePageRoute(): [PageId, (page: PageId, options?: { replace?: boolean }) => void] {
  const [page, setPage] = useState<PageId>(() => pageFromLocation());

  useEffect(() => {
    const sync = () => setPage(pageFromLocation());
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, []);

  useEffect(() => {
    document.title = pageTitle(page);
  }, [page]);

  const navigate = (next: PageId, options?: { replace?: boolean }) => goToPage(next, options);

  return [page, navigate];
}
