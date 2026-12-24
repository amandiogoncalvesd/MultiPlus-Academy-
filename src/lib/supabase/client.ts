import { createClient } from '@supabase/supabase-js';

/**
 * Tecto de espera para qualquer pedido ao Supabase.
 *
 * Sem isto, uma ligação lenta deixava o «A entrar…» indefinidamente: o `fetch`
 * do browser só desiste quando o sistema operativo decide, o que pode levar
 * minutos. Vinte segundos é o limite em que uma pessoa aceita esperar; depois
 * disso o ecrã diz o que se passou e deixa tentar outra vez.
 */
const SUPABASE_TIMEOUT_MS = 20_000;

/**
 * Enviar ficheiros é outra coisa: 50 MB num telemóvel levam minutos e abortar
 * aos 20 s tornaria impossível carregar material. O tecto é maior só quando o
 * corpo é um ficheiro.
 */
const SUPABASE_UPLOAD_TIMEOUT_MS = 120_000;

const baseFetch = globalThis.fetch.bind(globalThis);

const fetchWithTimeout: typeof fetch = async (input, init) => {
  const controller = new AbortController();
  let timedOut = false;

  const corpo = init?.body;
  const ehFicheiro =
    typeof FormData !== 'undefined' &&
    (corpo instanceof FormData || corpo instanceof Blob || corpo instanceof ArrayBuffer);
  const limite = ehFicheiro ? SUPABASE_UPLOAD_TIMEOUT_MS : SUPABASE_TIMEOUT_MS;

  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, limite);

  // Um `signal` já existente (o do chamador) continua a mandar: se ele abortar,
  // este aborta também.
  const external = init?.signal;
  const relayAbort = () => controller.abort();
  if (external) {
    if (external.aborted) controller.abort();
    else external.addEventListener('abort', relayAbort, { once: true });
  }

  try {
    return await baseFetch(input, { ...init, signal: controller.signal });
  } catch (error) {
    if (timedOut) {
      throw new Error(
        ehFicheiro
          ? 'timeout: o envio do ficheiro demorou mais de 2 minutos. A ligação pode estar muito lenta.'
          : 'timeout: o servidor não respondeu em 20 segundos. A ligação pode estar muito lenta.',
        { cause: error },
      );
    }
    throw error;
  } finally {
    clearTimeout(timer);
    external?.removeEventListener('abort', relayAbort);
  }
};

const rawUrl = (import.meta as any).env?.VITE_SUPABASE_URL || '';
const rawKey = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY || '';

const isUrlValid = rawUrl && rawUrl.startsWith('http') && !rawUrl.includes('placeholder') && !rawUrl.includes('your-project');
const isKeyValid = rawKey && rawKey !== 'placeholder-anon-key' && rawKey !== 'your-anon-key' && !rawKey.startsWith('your-');

if (!isUrlValid || !isKeyValid) {
  console.warn(
    'Supabase: Credenciais inválidas ou ausentes. Defina VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no .env. A autenticação não funcionará.'
  );
}

export const supabase = createClient(
  isUrlValid ? rawUrl : 'https://placeholder-project.supabase.co',
  isKeyValid ? rawKey : 'placeholder-anon-key',
  {
    global: { fetch: fetchWithTimeout },
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true,
    },
    realtime: {
      params: {
        eventsPerSecond: 10,
      },
    },
  }
);

export const isSupabaseMock = !isUrlValid || !isKeyValid;

