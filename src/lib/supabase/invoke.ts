import { supabase } from './client';

/**
 * Chamar uma edge function e receber o erro que ela escreveu.
 *
 * `supabase.functions.invoke` transforma qualquer resposta 4xx/5xx em
 * «Edge Function returned a non-2xx status code» e deita fora o corpo
 * `{ error: "..." }` que a função escreveu. O gestor via por isso um erro
 * genérico em vez de «Já existe uma conta com este email» ou «A palavra-passe
 * é demasiado fraca». `invokeFunction` lê esse corpo — e também um `{ error }`
 * que venha dentro de uma resposta 200 — e devolve sempre um `Error` com texto
 * legível.
 */

export type InvokeResult<T> = { data: T | null; error: Error | null };

type InvokeOptions = Parameters<typeof supabase.functions.invoke>[1];

type ErrorBody = {
  clone?: () => unknown;
  json?: () => Promise<unknown>;
  text?: () => Promise<string>;
};

type ErrorWithContext = { message?: string; context?: ErrorBody };

const MESSAGE_KEYS = ['error', 'message', 'msg'] as const;

function pickMessage(payload: unknown, keys: readonly string[] = MESSAGE_KEYS): string | null {
  if (!payload || typeof payload !== 'object') return null;
  const record = payload as Record<string, unknown>;
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return null;
}

/** Lê o corpo da resposta de erro, seja JSON ou texto simples. */
async function detailFromContext(context: unknown): Promise<string | null> {
  const response = context as ErrorBody | undefined;
  if (!response) return null;

  // `clone` evita consumir o corpo caso o cliente ainda o vá ler.
  const body: ErrorBody =
    typeof response.clone === 'function' ? (response.clone() as ErrorBody) : response;

  if (typeof body.json === 'function') {
    try {
      const message = pickMessage(await body.json());
      if (message) return message;
    } catch {
      // O corpo não é JSON; tenta-se o texto abaixo.
    }
  }

  if (typeof body.text === 'function') {
    try {
      const text = (await body.text()).trim();
      if (text && !text.startsWith('{') && !text.startsWith('<')) return text;
    } catch {
      // Sem corpo legível: fica a mensagem do próprio cliente.
    }
  }

  return null;
}

export async function invokeFunction<T = unknown>(
  name: string,
  options?: InvokeOptions,
): Promise<InvokeResult<T>> {
  const { data, error } = await supabase.functions.invoke(name, options);

  if (error) {
    const detail = await detailFromContext((error as ErrorWithContext).context);
    const fallback =
      (error as ErrorWithContext).message || 'A operação não foi concluída. Tente outra vez.';
    return { data: null, error: new Error(detail ?? fallback) };
  }

  const payload = (data ?? null) as T | null;
  if (payload && typeof payload === 'object') {
    // Numa resposta 200 só um `error` explícito conta como falha.
    const message = pickMessage(payload, ['error']);
    if (message) return { data: null, error: new Error(message) };
  }

  return { data: payload, error: null };
}
