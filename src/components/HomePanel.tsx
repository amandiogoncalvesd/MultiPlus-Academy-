import { useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronDown } from 'lucide-react';
import type { PageId } from '../types';
import { fetchSeasonContent, type SeasonContent } from './season/seasonContent';
import { ROUTES } from '../lib/router';
import { isAfterChristmas, isChristmasSeason, msUntilMidnight } from './season/useChristmas';
import CountdownClock from './season/CountdownClock';
import FairyLights from './season/FairyLights';
import Snow from './season/Snow';

/**
 * Página inicial — dezembro, em modo Natal.
 *
 * O que esta página faz: recebe. Não vende com palavras, não explica a
 * academia, não repete a mesma promessa em cinco secções. Abre com uma
 * fotografia e uma saudação, mostra a estação em três imagens, e fecha com
 * uma luz acesa. Tudo o que é informação da academia sai daqui — a
 * administração publica o que quiser, quando quiser.
 *
 * O que o código garante:
 * - **Rolagem nativa.** Nenhum `preventDefault`, nenhum `scroll-behavior`
 *   forçado, nenhum scroller interno. A página cresce em altura e o
 *   documento rola como qualquer página. O parallax lê o `scrollY` e aplica
 *   `transform`, que não interfere com a rolagem.
 * - **Quase nenhuma palavra.** Saudação, uma linha de fecho e os rótulos
 *   estritamente necessários para navegar. Nem um parágrafo de enchimento.
 * - **Um só pedido de ação.** "Inscrever-me", e mais nada. A época decora; o
 *   objetivo da página continua a ser uma candidatura.
 * - **Só arte própria.** As cinco imagens de `/public/season` foram criadas
 *   para esta página, na paleta da casa. Sem banco de imagens, sem licença
 *   de terceiros.
 */

interface HomePanelProps {
  setCurrentPage: (page: PageId) => void;
  onOpenSignUp: () => void;
}

interface GalleryItem {
  src: string;
  /** Texto alternativo: descreve o que se vê, não o que se sente. */
  alt: string;
  variant: 'tall' | 'wide' | 'macro';
  /** Legenda opcional. Só existe quando acrescenta algo à imagem. */
  caption?: string;
}

const GALLERY: GalleryItem[] = [
  {
    src: '/season/pine-bough.jpg',
    alt: 'Ramo de abeto com neve, atado com uma fita de seda dourada sobre fundo azul-escuro.',
    variant: 'tall',
  },
  {
    src: '/season/ornaments.jpg',
    alt: 'Três bolas de Natal — azul-escuro, dourada e marfim — suspensas por fios dourados sobre papel creme.',
    variant: 'wide',
  },
  {
    src: '/season/bauble-macro.jpg',
    alt: 'Bola de Natal dourada em grande plano, com luzes desfocadas ao fundo em azul-escuro.',
    variant: 'macro',
  },
];

/** Movimento do parallax, em px por unidade de deslocamento. Muito pouco: 6%. */
const PARALLAX_SHIFT = 0.06;

export default function HomePanel({ setCurrentPage, onOpenSignUp }: HomePanelProps) {
  const heroArtRef = useRef<HTMLDivElement | null>(null);
  const closeArtRef = useRef<HTMLDivElement | null>(null);

  /**
   * Dia de Natal já passado mas ainda dentro da época (26 de dezembro a 15 de
   * janeiro): a saudação no presente deixa de fazer sentido e passa a
   * memória — "Foi Natal". Avalia-se uma vez, na montagem, e depois de a
   * meia-noite passar enquanto o separador está aberto — pelo prazo do
   * relógio, não por um temporizador a mais.
   */
  const [christmasPassed, setChristmasPassed] = useState(() => isAfterChristmas());

  /**
   * A arte de Natal vigora até 15 de janeiro. Fora desse intervalo a página
   * não finge que ainda é Natal: fica só o conteúdo que a administração
   * publicar. O valor é avaliado uma vez, na montagem.
   */
  const [inSeason] = useState(() => isChristmasSeason());

  /**
   * Conteúdo escrito pela administração. Começa vazio e aparece quando chega:
   * a arte nunca espera pela base de dados, e um erro de leitura deixa a
   * página exactamente como está desenhada, sem caixa de erro à vista de quem
   * só veio ver a montra.
   */
  const [content, setContent] = useState<SeasonContent | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchSeasonContent().then((next) => {
      if (!cancelled) setContent(next);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  /**
   * Parallax nativo: um único `scroll` passivo, lido com `requestAnimationFrame`
   * e aplicado a `transform`. Não toca em `scrollTop`, não altera a altura do
   * documento e não trava o gesto. Desligado por completo com movimento
   * reduzido e em ecrãs pequenos, onde o deslocamento custa mais do que dá.
   */
  useEffect(() => {
    // jsdom e browsers antigos podem não ter `matchMedia`. Sem ele, assume-se
    // movimento normal: o CSS já desliga as animações decorativas por si.
    const prefersReducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    let frame = 0;

    const apply = () => {
      frame = 0;
      const viewport = window.innerHeight;
      const hero = heroArtRef.current;
      const close = closeArtRef.current;

      if (hero) {
        const shift = Math.min(window.scrollY, viewport) * PARALLAX_SHIFT;
        hero.style.transform = `translate3d(0, ${shift.toFixed(1)}px, 0)`;
      }

      if (close) {
        const rect = close.getBoundingClientRect();
        // Só se move quando entra no ecrã; fora dele, o valor fica em 0 e o
        // browser não recalcula pinturas.
        if (rect.top < viewport && rect.bottom > 0) {
          const progress = 1 - rect.top / viewport;
          close.style.transform = `translate3d(0, ${(-progress * 18).toFixed(1)}px, 0)`;
        }
      }
    };

    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(apply);
    };

    apply();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  useEffect(() => {
    // Um prazo por meia-noite, não um intervalo por segundo. O valor é
    // recalculado do relógio quando dispara, e não herdado do render anterior
    // — um `setTimeout` antigo não pode repor um "Foi" que já não é verdade.
    const timeout = window.setTimeout(() => {
      const passed = isAfterChristmas();
      setChristmasPassed((current) => (current === passed ? current : passed));
    }, Math.min(60_000, Math.max(1_000, msUntilMidnight())));
    return () => window.clearTimeout(timeout);
  }, []);

  const startApplication = () => {
    onOpenSignUp();
  };

  /**
   * Ação principal. A administração pode trocar o rótulo e o destino: uma rota
   * interna (`/programas`) ou um endereço completo (WhatsApp, formulário
   * externo). Quando não há destino definido, a ação é a candidatura — o
   * comportamento de sempre.
   */
  const seasonCta = content?.ctaLabel
    ? { label: content.ctaLabel, href: content.ctaHref }
    : null;

  /**
   * Destino de uma rota interna. Compara-se o caminho (`/programas`) com a
   * tabela de rotas do router — nunca o identificador da página, que é
   * `courses` e nunca coincide com o caminho. Um destino interno que não seja
   * uma página conhecida (ex.: `/#galeria`) sai por navegação normal.
   */
  const followInternal = (href: string) => {
    const known = (Object.entries(ROUTES) as Array<[PageId, string]>).find(([, path]) => path === href);
    if (known) {
      setCurrentPage(known[0]);
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }
    window.location.assign(href);
  };

  /**
   * O fecho só tem conteúdo enquanto a época verbal fizer sentido: até 25 de
   * dezembro diz-se "A próxima turma tem lugar para si"; de 26 em diante só
   * fica se a administração escrever um fecho próprio. Daí em diante a
   * imagem da janela falava sozinha, mas botões soltos seriam pior do que
   * imagem nenhuma — por isso os controlos saem e a imagem fica.
   */
  const showClosing = !christmasPassed || Boolean(content?.closing);

  const ctaContent = (
    <>
      {seasonCta?.label ?? 'Inscrever-me'}
      <ArrowRight size={17} aria-hidden="true" />
    </>
  );

  const ctaNode = seasonCta?.href ? (
    seasonCta.href.startsWith('/') ? (
      <button type="button" onClick={() => followInternal(seasonCta.href as string)} className="mp-x-cta">
        {ctaContent}
      </button>
    ) : (
      <a href={seasonCta.href} className="mp-x-cta">
        {ctaContent}
      </a>
    )
  ) : (
    <button type="button" onClick={startApplication} className="mp-x-cta">
      {ctaContent}
    </button>
  );

  /**
   * Fora da época: papel, uma linha, e o caminho para os programas. Sem
   * fotografias de inverno, sem neve, sem contagem. Se a administração
   * escreveu uma saudação, usa-se essa; caso contrário, o nome da casa.
   */
  if (!inSeason) {
    return (
      <div className="mp-x-off" id="home-panel-root">
        <div className="mp-x-off__inner">
          <p className="mp-x-off__kicker">MultiPlus Academy</p>
          <h1 className="mp-x-off__title">{content?.greeting ?? 'MultiPlus Academy'}</h1>
          {content?.lead && <p className="mp-x-off__lead">{content.lead}</p>}

          <div className="mp-x-off__actions">
            <button
              type="button"
              onClick={() => {
                setCurrentPage('courses');
                window.scrollTo({ top: 0, behavior: 'auto' });
              }}
              className="mp-x-cta mp-x-cta--ink"
            >
              Ver programas
              <ArrowRight size={17} aria-hidden="true" />
            </button>
            <button type="button" onClick={startApplication} className="mp-x-cta mp-x-cta--line">
              {seasonCta?.label ?? 'Inscrever-me'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mp-xmas" id="home-panel-root">
      {/* ── Abertura ────────────────────────────────────────────────────── */}
      <section className="mp-x-hero" aria-labelledby="season-greeting">
        <div ref={heroArtRef} className="mp-x-hero__art">
          <img
            src="/season/hero-snow.jpg"
            width={1672}
            height={941}
            alt="Floresta de abetos cobertos de neve, sob um céu azul-escuro com uma luz dourada no horizonte."
            fetchPriority="high"
            decoding="async"
          />
        </div>
        <div className="mp-x-hero__veil" aria-hidden="true" />
        <Snow />
        <FairyLights />
        <CountdownClock />

        <div className="mp-x-hero__inner">
          <p className="mp-x-hero__kicker">MultiPlus Academy</p>

          <h1 id="season-greeting" className="mp-x-hero__title">
            {content?.greeting ? (
              content.greeting
            ) : (
              <>
                {/* O espaço explícito importa: sem ele o texto do título seria
                    "FelizNatal" para um leitor de ecrã ou um motor de busca.
                    O `span` é de bloco, por isso o espaço não se vê. */}
                {christmasPassed ? 'Foi' : 'Feliz'}{' '}
                <span className="mp-x-hero__script">Natal</span>
              </>
            )}
          </h1>

          {/* Frase da administração: só existe se for escrita. Sem texto de
              apoio por omissão — a página não fala por ninguém. */}
          {content?.lead && <p className="mp-x-hero__lead">{content.lead}</p>}

          <hr className="mp-x-hero__rule" aria-hidden="true" />

          {ctaNode}
        </div>

        <p className="mp-x-hero__cue" aria-hidden="true">
          <span>Deslize</span>
        </p>
      </section>

      {/* ── Galeria ─────────────────────────────────────────────────────
          A única coisa que se mostra depois da abertura. Sem título de
          secção, sem parágrafo de enquadramento: as imagens seguidas já se
          explicam, e um rótulo por cima delas roubaria o primeiro olhar. */}
      <section className="mp-x-gallery" aria-label="Decoração de Natal">
        {GALLERY.map((item) => (
          <figure key={item.src} className={`mp-x-frame mp-x-frame--${item.variant}`}>
            <img src={item.src} alt={item.alt} loading="lazy" decoding="async" />
            {item.caption && <figcaption className="mp-x-frame__caption">{item.caption}</figcaption>}
          </figure>
        ))}
      </section>

      {/* ── Fecho ──────────────────────────────────────────────────────── */}
      <section
        className={`mp-x-close ${showClosing ? '' : 'mp-x-close--bare'}`.trim()}
        aria-labelledby={showClosing ? 'season-closing' : undefined}
        aria-label={showClosing ? undefined : 'Janela acesa na neve'}
      >
        <div ref={closeArtRef} className="mp-x-close__art">
          <img
            src="/season/window-light.jpg"
            width={1376}
            height={768}
            alt="Uma janela iluminada a ouro num edifício de madeira coberto de neve, numa noite azul."
            loading="lazy"
            decoding="async"
          />
        </div>
        <div className="mp-x-close__veil" aria-hidden="true" />
        <Snow />

        {showClosing && (
        <div className="mp-x-close__inner">
          <h2 id="season-closing" className="mp-x-close__line">
            {content?.closing ?? 'A próxima turma tem lugar para si.'}
          </h2>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
            {ctaNode}
            <button
              type="button"
              onClick={() => {
                setCurrentPage('courses');
                window.scrollTo({ top: 0, behavior: 'auto' });
              }}
              className="mp-x-cta mp-x-cta--quiet"
            >
              Ver programas
              <ChevronDown size={17} aria-hidden="true" />
            </button>
          </div>
        </div>
        )}
      </section>
    </div>
  );
}
