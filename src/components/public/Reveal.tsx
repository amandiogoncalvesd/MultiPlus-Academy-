import { useEffect, useRef, useState, type ReactNode } from 'react';

/**
 * Revelação ao entrar no ecrã.
 *
 * Neste momento nenhuma página o usa: a página inicial deixou de ter blocos
 * de texto a revelar (o movimento passou a ser da própria arte), e as páginas
 * de conteúdo são curtas de mais para precisarem de um gatilho por secção.
 * Fica na biblioteca porque é a resposta correcta para uma página longa de
 * leitura — e não um efeito decorativo. Quem o usar: um bloco por secção, com
 * um `delay` no máximo, nunca por item de lista.
 *
 * Um só gesto para a página inteira: o bloco sobe 16px e aparece. Não há
 * escalonamento por item nem animação em cada cartão — o movimento explica a
 * passagem entre secções, não decora o conteúdo.
 *
 * O `<div>` é fixo de propósito: um `ref` aplicado a um elemento dinâmico
 * (`as`) recebe o tipo errado e não resolve, o que quebra em ambientes sem
 * `IntersectionObserver` (jsdom, browsers antigos). Aqui o wrapper é sempre o
 * mesmo e o elemento semântico fica dentro.
 */

interface RevealProps {
  children: ReactNode;
  /** Atraso em ms. Reservado a um elemento por secção, nunca a listas. */
  delay?: number;
  className?: string;
}

function reduceMotion() {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export function Reveal({ children, delay = 0, className = '' }: RevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [shown, setShown] = useState(reduceMotion);

  useEffect(() => {
    if (shown) return;

    const node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setShown(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShown(true);
          observer.disconnect();
        }
      },
      { rootMargin: '0px 0px -12% 0px', threshold: 0.05 },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [shown]);

  return (
    <div
      ref={ref}
      className={`mp-reveal ${shown ? 'mp-reveal--in' : ''} ${className}`.trim()}
      style={{ transitionDelay: shown ? `${delay}ms` : '0ms' }}
    >
      {children}
    </div>
  );
}
