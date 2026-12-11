import { useEffect, useMemo, useState } from 'react';
import { BLOG_POSTS } from '../data';
import { BlogPost, PageId } from '../types';
import { ArrowLeft, ArrowRight, CalendarDays, Clock3, Search, Share2 } from 'lucide-react';
import { EmptyState } from './ui/States';
import { toast } from './ui/Toast';

interface BlogPanelProps {
  setCurrentPage: (page: PageId) => void;
}

/** Notas da formadora. Conteúdo editorial da academia, datado e assinado. */
export default function BlogPanel(_props: BlogPanelProps) {
  const [selectedPost, setSelectedPost] = useState<BlogPost | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');

  const categories = useMemo(
    () => ['all', ...Array.from(new Set(BLOG_POSTS.map((post) => post.category)))],
    [],
  );

  const filtered = useMemo(
    () =>
      BLOG_POSTS.filter((post) => {
        const haystack = `${post.title} ${post.excerpt} ${post.content}`.toLowerCase();
        const matchesSearch = haystack.includes(searchTerm.trim().toLowerCase());
        const matchesCategory = activeCategory === 'all' || post.category === activeCategory;
        return matchesSearch && matchesCategory;
      }),
    [searchTerm, activeCategory],
  );

  useEffect(() => {
    if (!selectedPost) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSelectedPost(null);
    };
    document.addEventListener('keydown', onKey);
    window.scrollTo({ top: 0, behavior: 'auto' });
    return () => document.removeEventListener('keydown', onKey);
  }, [selectedPost]);

  const share = async (post: BlogPost) => {
    const url = `${window.location.origin}/blog#${post.slug}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: post.title, text: post.excerpt, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      toast.success('Link copiado para a área de transferência.');
    } catch {
      toast.error('Não foi possível partilhar. Copie o endereço da barra do navegador.');
    }
  };

  /* ---------- Artigo ---------- */
  if (selectedPost) {
    return (
      <article id="blog-panel-root" className="bg-cream-200 pb-20">
        <div className="mx-auto max-w-3xl px-4 pb-10 pt-24 sm:px-6 lg:px-8 lg:pt-28">
          <button
            type="button"
            onClick={() => setSelectedPost(null)}
            className="mb-8 inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-body/80 hover:text-ink-900"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Todas as notas
          </button>

          <p className="text-sm font-semibold text-accent">{selectedPost.category}</p>
          <h1 className="mt-3 font-serif text-3xl font-semibold leading-tight text-ink-900 text-balance sm:text-4xl">
            {selectedPost.title}
          </h1>

          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-border pb-6 text-sm text-muted-strong">
            <span className="flex items-center gap-1.5">
              <CalendarDays size={15} aria-hidden="true" />
              {selectedPost.date}
            </span>
            <span className="flex items-center gap-1.5">
              <Clock3 size={15} aria-hidden="true" />
              {selectedPost.readTime}
            </span>
            <span>
              Por <strong className="font-semibold text-ink-900">{selectedPost.author.name}</strong>, {selectedPost.author.role}
            </span>
            <button
              type="button"
              onClick={() => share(selectedPost)}
              className="ml-auto inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 font-semibold text-ink-900 hover:bg-cream-150"
            >
              <Share2 size={15} aria-hidden="true" />
              Partilhar
            </button>
          </div>

          <div className="mt-8 space-y-5 text-base leading-[1.75] text-body">
            {selectedPost.content.split('\n\n').map((paragraph, index) => (
              <p key={index} className="max-w-[68ch]">
                {paragraph}
              </p>
            ))}
          </div>

          <footer className="mt-12 flex flex-col gap-4 rounded-2xl border border-border bg-white p-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-serif text-lg font-semibold text-ink-900">Quer estudar isto a sério?</p>
              <p className="mt-1 text-sm text-body/85">O programa cobre estes temas em profundidade, com prática avaliada.</p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedPost(null)}
              className="ledger-primary shrink-0"
            >
              Ver programas
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          </footer>
        </div>
      </article>
    );
  }

  /* ---------- Índice ---------- */
  return (
    <div id="blog-panel-root" className="bg-cream-200 pb-20">
      <header className="border-b border-border bg-white">
        <div className="mx-auto max-w-6xl px-4 pb-10 pt-24 sm:px-6 lg:px-8 lg:pt-28">
          <p className="mp-eyebrow">Notas</p>
          <h1 className="mt-4 max-w-[24ch] font-serif text-3xl font-semibold leading-tight text-ink-900 text-balance sm:text-4xl">
            Notas para quem está a aprender inglês.
          </h1>
          <p className="mt-4 max-w-[58ch] text-base leading-relaxed text-body/85">
            Publicações curtas da equipa docente sobre o estudo da língua, hábitos de prática e
            o que muda quando se passa do português para o inglês.
          </p>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        {BLOG_POSTS.length > 0 && (
        <div className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-xs">
            <label htmlFor="blog-search" className="sr-only">
              Pesquisar artigos
            </label>
            <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-strong" aria-hidden="true" />
            <input
              id="blog-search"
              type="search"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Pesquisar artigos…"
              className="ledger-input pl-10"
            />
          </div>
          <div className="flex gap-1.5 overflow-x-auto scrollbar-none" role="group" aria-label="Filtrar por tema">
            {categories.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setActiveCategory(category)}
                aria-pressed={activeCategory === category}
                className={`min-h-10 whitespace-nowrap rounded-lg px-3 text-sm font-semibold transition-colors ${
                  activeCategory === category
                    ? 'bg-ink-900 text-white'
                    : 'border border-border bg-white text-body hover:border-border-strong hover:text-ink-900'
                }`}
              >
                {category === 'all' ? 'Todos' : category}
              </button>
            ))}
          </div>
        </div>
        )}

        {filtered.length === 0 ? (
          <EmptyState
            className="mt-8"
            title={BLOG_POSTS.length === 0 ? 'Ainda não há artigos publicados' : 'Nenhum artigo encontrado'}
            description={
              BLOG_POSTS.length === 0
                ? 'As notas da equipa docente aparecem aqui assim que forem publicadas.'
                : 'Tente outro termo ou veja todos os artigos.'
            }
            action={
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  setActiveCategory('all');
                }}
                className="ledger-secondary"
              >
                Limpar filtros
              </button>
            }
          />
        ) : (
          <ul className="mt-8 divide-y divide-border">
            {filtered.map((post) => (
              <li key={post.id}>
                <article className="grid gap-5 py-8 sm:grid-cols-[14rem_1fr] sm:gap-8">
                  <img
                    src={post.image}
                    alt=""
                    width={448}
                    height={280}
                    loading="lazy"
                    className="aspect-[16/10] w-full rounded-xl border border-border object-cover"
                  />
                  <div>
                    <p className="text-sm font-semibold text-accent">{post.category}</p>
                    <h2 className="mt-1.5 font-serif text-xl font-semibold leading-snug text-ink-900">
                      <button
                        type="button"
                        onClick={() => setSelectedPost(post)}
                        className="text-left hover:underline hover:decoration-accent hover:decoration-2 hover:underline-offset-4"
                      >
                        {post.title}
                      </button>
                    </h2>
                    <p className="mt-2 max-w-[62ch] text-sm leading-relaxed text-body/85">{post.excerpt}</p>
                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-strong">
                      <span className="flex items-center gap-1.5">
                        <CalendarDays size={14} aria-hidden="true" />
                        {post.date}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Clock3 size={14} aria-hidden="true" />
                        {post.readTime}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedPost(post)}
                        className="font-semibold text-ink-900 hover:text-accent"
                      >
                        Ler artigo
                      </button>
                    </div>
                  </div>
                </article>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
