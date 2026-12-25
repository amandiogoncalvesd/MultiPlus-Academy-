import { supabase } from '../supabase/client';

/**
 * O que fica registado, e o que não fica.
 *
 * A administração precisa de saber **quem entrou, quando, quantas vezes, que
 * páginas abriu e que aulas viu** — não precisa de saber o que as pessoas
 * escrevem. Este módulo regista acontecimentos: o endereço, a entidade (aula,
 * material) e a duração. Nunca o conteúdo de uma mensagem, uma nota, uma
 * palavra-passe ou uma tecla.
 *
 * Regras que o resto do código não tem de repetir:
 *
 *  - **Uma sessão por aba.** O identificador vive em `sessionStorage`; recarregar
 *    a página não inventa uma nova entrada, e a base também tem um índice único
 *    que recusa duas entradas para a mesma sessão.
 *  - **Páginas repetidas não contam duas vezes.** A mesma página dentro de 15
 *    segundos é a mesma visita (renderizações duplas, voltar atrás, o React a
 *    montar duas vezes em desenvolvimento).
 *  - **Nada disto pode partir a aplicação.** Sem rede, sem permissão, sem
 *    tabela: o erro é engolido. Uma falha a registar não pode impedir alguém de
 *    estudar.
 *  - **Envio em lotes**, a cada poucos segundos, para não fazer um pedido por
 *    clique.
 */

export type ActivityEventType =
  | 'SESSION_START'
  | 'SESSION_END'
  | 'PAGE_VIEW'
  | 'LESSON_OPEN'
  | 'LESSON_COMPLETE'
  | 'VIDEO_PROGRESS'
  | 'MATERIAL_OPEN'
  | 'ASSIGNMENT_OPEN'
  | 'ASSESSMENT_OPEN'
  | 'MESSAGE_SENT'
  | 'DOWNLOAD';

export interface ActivityRecord {
  user_id: string;
  session_id: string;
  event_type: ActivityEventType;
  path?: string | null;
  entity_type?: string | null;
  entity_id?: string | null;
  duration_seconds?: number | null;
  metadata?: Record<string, unknown>;
  occurred_at: string;
}

const SESSION_KEY = 'multiplus:activity-session';
const STARTED_KEY = 'multiplus:activity-started';
const PAGE_WINDOW_MS = 15_000;
const FLUSH_DELAY_MS = 4_000;
const MAX_QUEUE = 120;

/** Mapa de páginas vistas recentemente, para não contar a mesma duas vezes. */
const lastPageAt = new Map<string, number>();

let sessionId: string | null = null;
let userId: string | null = null;
let queue: ActivityRecord[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;

/** Só o suficiente para o painel dizer «Chrome · Android». Nunca o user-agent completo. */
export function describeDevice(userAgent: string): string {
  const browser = /Edg\//.test(userAgent)
    ? 'Edge'
    : /OPR\//.test(userAgent)
      ? 'Opera'
      : /Firefox\//.test(userAgent)
        ? 'Firefox'
        : /Chrome\//.test(userAgent)
          ? 'Chrome'
          : /Safari\//.test(userAgent)
            ? 'Safari'
            : 'Navegador';

  const system = /Android/.test(userAgent)
    ? 'Android'
    : /iPhone|iPad|iPod/.test(userAgent)
      ? 'iOS'
      : /Windows/.test(userAgent)
        ? 'Windows'
        : /Mac OS X/.test(userAgent)
          ? 'macOS'
          : /Linux/.test(userAgent)
            ? 'Linux'
            : '';

  return system ? `${browser} · ${system}` : browser;
}

function storage(): Storage | null {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  // Fallback sem `randomUUID` (browsers antigos): UUID v4 à mão.
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const random = (Math.random() * 16) | 0;
    const value = char === 'x' ? random : (random & 0x3) | 0x8;
    return value.toString(16);
  });
}

function currentSessionId(): string {
  if (sessionId) return sessionId;
  const store = storage();
  const saved = store?.getItem(SESSION_KEY);
  sessionId = saved || newId();
  store?.setItem(SESSION_KEY, sessionId);
  return sessionId;
}

function deviceMetadata(): Record<string, unknown> {
  const agent = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  return {
    device: describeDevice(agent),
    language: typeof navigator !== 'undefined' ? navigator.language : null,
  };
}

function isOnline(): boolean {
  return typeof navigator === 'undefined' || navigator.onLine !== false;
}

function scheduleFlush() {
  if (timer) return;
  timer = setTimeout(() => {
    timer = null;
    void flush();
  }, FLUSH_DELAY_MS);
}

function enqueue(record: ActivityRecord) {
  if (!userId) return;
  queue.push(record);
  if (queue.length > MAX_QUEUE) queue = queue.slice(queue.length - MAX_QUEUE);
  scheduleFlush();
}

/**
 * Envia o que está em fila. Devolve `true` quando a fila ficou vazia.
 * Nunca lança: quem chama é um efeito de interface, não um ecrã de erro.
 */
export async function flush(): Promise<boolean> {
  if (!queue.length) return true;
  if (!isOnline()) return false;

  const batch = queue.slice(0, 40);
  queue = queue.slice(batch.length);

  try {
    const { error } = await supabase.from('activity_events').insert(batch);
    if (error) {
      // Sem permissão ou sem rede: devolve ao início da fila para a próxima
      // tentativa, mas sem crescer sem limite.
      queue = [...batch, ...queue].slice(-MAX_QUEUE);
      return false;
    }
    if (queue.length) scheduleFlush();
    return queue.length === 0;
  } catch {
    queue = [...batch, ...queue].slice(-MAX_QUEUE);
    return false;
  }
}

export interface TrackOptions {
  path?: string | null;
  entityType?: string | null;
  entityId?: string | null;
  durationSeconds?: number | null;
  metadata?: Record<string, unknown>;
}

export const activityTracker = {
  /** Chamado quando a sessão de autenticação fica conhecida. Idempotente. */
  startSession(id: string) {
    userId = id;
    const store = storage();
    const started = store?.getItem(STARTED_KEY);
    currentSessionId();
    if (started) return;

    store?.setItem(STARTED_KEY, '1');
    const record: ActivityRecord = {
      user_id: id,
      session_id: currentSessionId(),
      event_type: 'SESSION_START',
      path: typeof window !== 'undefined' ? window.location.pathname : null,
      metadata: deviceMetadata(),
      occurred_at: new Date().toISOString(),
    };

    // A entrada é enviada logo: é o acontecimento que a administração mais
    // procura, e não pode depender de a pessoa continuar na página. Sem rede,
    // fica em fila e sai na primeira oportunidade.
    if (!isOnline()) {
      enqueue(record);
      return;
    }

    void supabase
      .from('activity_events')
      .insert(record)
      .then(({ error }) => {
        // 23505 = já registada (outra aba, recarga). Não é um problema.
        if (error && error.code !== '23505') enqueue(record);
      });

    // Recarregar a página não volta a disparar o efeito de navegação (o
    // endereço não mudou), por isso a primeira página é registada aqui — é
    // exactamente a informação «onde ele estava quando voltou».
    if (typeof window !== 'undefined') {
      activityTracker.pageView(`${window.location.pathname}${window.location.search}`);
    }
  },

  /** Fim de sessão: o tempo até aqui é a última coisa que se sabe da pessoa. */
  async endSession() {
    if (!userId) return;
    const record: ActivityRecord = {
      user_id: userId,
      session_id: currentSessionId(),
      event_type: 'SESSION_END',
      metadata: deviceMetadata(),
      occurred_at: new Date().toISOString(),
    };
    try {
      await flush();
      await supabase.from('activity_events').insert(record);
    } catch {
      /* sair nunca pode falhar por causa do registo */
    }
    storage()?.removeItem(STARTED_KEY);
    storage()?.removeItem(SESSION_KEY);
    sessionId = null;
    userId = null;
    lastPageAt.clear();
  },

  /** Uma página aberta. A mesma página em menos de 15 s é a mesma visita. */
  pageView(path: string) {
    if (!userId) return;
    const now = Date.now();
    const previous = lastPageAt.get(path);
    if (previous && now - previous < PAGE_WINDOW_MS) return;
    lastPageAt.set(path, now);
    if (lastPageAt.size > 40) lastPageAt.clear();

    enqueue({
      user_id: userId,
      session_id: currentSessionId(),
      event_type: 'PAGE_VIEW',
      path,
      metadata: deviceMetadata(),
      occurred_at: new Date(now).toISOString(),
    });
  },

  /** Aula aberta — o que faltava para responder «que aulas viu?». */
  lessonOpen(lessonId: string, courseId?: string | null) {
    if (!userId) return;
    enqueue({
      user_id: userId,
      session_id: currentSessionId(),
      event_type: 'LESSON_OPEN',
      entity_type: 'lesson',
      entity_id: lessonId,
      path: typeof window !== 'undefined' ? window.location.pathname : null,
      metadata: { course_id: courseId ?? null, ...deviceMetadata() },
      occurred_at: new Date().toISOString(),
    });
  },

  lessonComplete(lessonId: string, courseId?: string | null) {
    if (!userId) return;
    enqueue({
      user_id: userId,
      session_id: currentSessionId(),
      event_type: 'LESSON_COMPLETE',
      entity_type: 'lesson',
      entity_id: lessonId,
      metadata: { course_id: courseId ?? null },
      occurred_at: new Date().toISOString(),
    });
    void flush();
  },

  /** Tempo de vídeo realmente reproduzido, em segundos. */
  videoProgress(lessonId: string, seconds: number) {
    if (!userId || seconds <= 0) return;
    enqueue({
      user_id: userId,
      session_id: currentSessionId(),
      event_type: 'VIDEO_PROGRESS',
      entity_type: 'lesson',
      entity_id: lessonId,
      duration_seconds: Math.min(Math.round(seconds), 600),
      occurred_at: new Date().toISOString(),
    });
  },

  /** Qualquer outro acontecimento pontual. */
  track(type: ActivityEventType, options: TrackOptions = {}) {
    if (!userId) return;
    enqueue({
      user_id: userId,
      session_id: currentSessionId(),
      event_type: type,
      path: options.path ?? null,
      entity_type: options.entityType ?? null,
      entity_id: options.entityId ?? null,
      duration_seconds: options.durationSeconds ?? null,
      metadata: options.metadata ?? {},
      occurred_at: new Date().toISOString(),
    });
  },

  /** Para os testes: limpa estado e fila sem enviar nada. */
  __reset() {
    queue = [];
    sessionId = null;
    userId = null;
    lastPageAt.clear();
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
    storage()?.removeItem(SESSION_KEY);
    storage()?.removeItem(STARTED_KEY);
  },

  /** Para os testes: o que está à espera de envio. */
  __queue(): ActivityRecord[] {
    return [...queue];
  },
};
