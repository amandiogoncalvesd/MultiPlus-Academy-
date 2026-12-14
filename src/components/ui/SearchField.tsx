import { forwardRef, useEffect, useRef, type InputHTMLAttributes } from 'react';
import { Search, X } from 'lucide-react';

/**
 * Campo de pesquisa em pílula.
 *
 * Origem: componente "cir-search" enviado pelo cliente. Mantive a forma que
 * lhe dava carácter — pílula, ícone à esquerda, atalho à direita — e mudei o
 * que era genérico:
 *
 * - Sem `styled-components`: o projeto usa Tailwind + `index.css`. Trazer uma
 *   biblioteca de CSS-in-JS por causa de um campo seria peso morto.
 * - Sem Inter: a casa usa Manrope. Uma segunda família num controlo de UI
 *   parte a hierarquia tipográfica.
 * - O anel de foco era azul `#2e7def` — azul de interface padrão, que não
 *   existe na paleta. Passa a usar o ouro da marca.
 * - O atalho `⌘ K` era decorativo. Ou funciona, ou não se mostra: aqui
 *   funciona mesmo, e anuncia-se como `Ctrl K` fora do Mac.
 */

interface SearchFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'onChange' | 'value'> {
  /** Nome acessível do campo. Obrigatório: um campo de pesquisa sem nome é um muro. */
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** Mostra a tecla de atalho e regista o atalho global. */
  shortcut?: boolean;
  className?: string;
}

function isMac() {
  if (typeof navigator === 'undefined') return false;
  return /Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent);
}

export const SearchField = forwardRef<HTMLInputElement, SearchFieldProps>(function SearchField(
  { label, value, onChange, shortcut = true, placeholder = 'Pesquisar', className = '', ...rest },
  forwardedRef,
) {
  const innerRef = useRef<HTMLInputElement>(null);
  const id = rest.id ?? 'mp-search-field';

  // Atalho real: sem isto, mostrar `⌘ K` seria uma promessa falsa.
  useEffect(() => {
    if (!shortcut) return;

    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        innerRef.current?.focus();
        innerRef.current?.select();
      }
    };

    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [shortcut]);

  return (
    <div className={`mp-search ${className}`.trim()}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>

      <Search size={16} className="mp-search__icon" aria-hidden="true" />

      <input
        {...rest}
        ref={(node) => {
          innerRef.current = node;
          if (typeof forwardedRef === 'function') forwardedRef(node);
          else if (forwardedRef) forwardedRef.current = node;
        }}
        id={id}
        type="search"
        className="mp-search__field"
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />

      {value ? (
        <button
          type="button"
          onClick={() => {
            onChange('');
            innerRef.current?.focus();
          }}
          aria-label="Limpar pesquisa"
          className="mp-search__clear"
        >
          <X size={14} aria-hidden="true" />
        </button>
      ) : shortcut ? (
        <kbd className="mp-search__kbd" aria-hidden="true">
          {isMac() ? '⌘ K' : 'Ctrl K'}
        </kbd>
      ) : null}
    </div>
  );
});
