import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { IDLE, type AutosaveState } from '../lib/lessons/autosave';

interface Options<T> {
  /** O que seria guardado. Comparado por referência: quem chama cria um objecto novo. */
  value: T;
  /** Falso enquanto não há nada que guardar (ex.: aula ainda por criar). */
  enabled: boolean;
  save: (value: T) => Promise<unknown>;
  /** Espera depois da última tecla. Uma pausa a escrever não é 12 pedidos. */
  delay?: number;
}

/**
 * Gravação automática com estado à vista.
 *
 * Devolve o estado e `flush()`, para o botão «Guardar» poder forçar a escrita
 * imediata sem esperar pelo temporizador.
 */
export function useAutosave<T>({ value, enabled, save, delay = 1200 }: Options<T>) {
  const [state, setState] = useState<AutosaveState>(IDLE);

  const valueRef = useRef(value);
  const saveRef = useRef(save);
  const timerRef = useRef<number | null>(null);
  /** O último valor que já foi para o servidor, para não reescrever igual. */
  const persistedRef = useRef<string | null>(null);
  const mountedRef = useRef(true);

  valueRef.current = value;
  saveRef.current = save;

  /**
   * A comparação é pelo conteúdo, não pela referência: quem chama passa
   * `useAutosave({ value: { titulo, descricao } })` e esse objecto é novo a cada
   * render. Comparar referências punha o efeito a correr para sempre — o aviso
   * de que mudou nunca se calava.
   */
  const signature = useMemo(() => {
    try {
      return JSON.stringify(value);
    } catch {
      return null;
    }
  }, [value]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const run = useCallback(async (next: T, nextSignature: string | null) => {
    setState({ status: 'saving' });
    try {
      await saveRef.current(next);
      persistedRef.current = nextSignature;
      if (mountedRef.current) setState({ status: 'saved', at: Date.now() });
    } catch {
      if (mountedRef.current) setState({ status: 'error', at: Date.now() });
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    if (persistedRef.current !== null && persistedRef.current === signature) return;

    setState({ status: 'dirty' });
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      void run(valueRef.current, signature);
    }, delay);

    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [signature, enabled, delay, run]);

  /** Escreve já o que está à espera — o «Guardar» explícito. */
  const flush = useCallback(async () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (!enabled || (persistedRef.current !== null && persistedRef.current === signature)) return;
    await run(valueRef.current, signature);
  }, [enabled, run, signature]);

  return { state, flush };
}
