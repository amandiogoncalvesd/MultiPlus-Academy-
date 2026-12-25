import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { describeDevice } from './tracker';

/**
 * O registo de actividade tem de ser discreto e previsível.
 *
 * O que se prova aqui: um dispositivo é descrito em duas palavras (nunca o
 * user-agent inteiro), a mesma página não conta duas vezes, e sem sessão de
 * autenticação não se regista nada — porque não há a quem atribuir.
 */

const insert = vi.fn();

vi.mock('../supabase/client', () => ({
  supabase: {
    from: () => ({
      insert: (...args: unknown[]) => insert(...args),
    }),
  },
}));

const { activityTracker, flush } = await import('./tracker');

const onLine = Object.getOwnPropertyDescriptor(window.navigator, 'onLine');

function setOnline(value: boolean) {
  Object.defineProperty(window.navigator, 'onLine', { configurable: true, value });
}

beforeEach(() => {
  setOnline(true);
  insert.mockReset();
  insert.mockResolvedValue({ error: null });
  activityTracker.__reset();
});

afterEach(() => {
  activityTracker.__reset();
  if (onLine) Object.defineProperty(window.navigator, 'onLine', onLine);
  else setOnline(true);
});

describe('describeDevice', () => {
  it('resume o browser e o sistema', () => {
    expect(
      describeDevice(
        'Mozilla/5.0 (Linux; Android 13; SM-A135F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36',
      ),
    ).toBe('Chrome · Android');
    expect(
      describeDevice(
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15',
      ),
    ).toBe('Safari · macOS');
    expect(describeDevice('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Firefox/121.0')).toBe(
      'Firefox · Windows',
    );
  });

  it('nunca devolve o user-agent inteiro', () => {
    const agent = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/119.0 Safari/537.36';
    expect(describeDevice(agent)).toBe('Chrome · Linux');
    expect(describeDevice(agent).length).toBeLessThan(30);
  });
});

describe('pageView', () => {
  it('não regista nada sem sessão de autenticação', () => {
    activityTracker.pageView('/aluno');
    expect(activityTracker.__queue()).toHaveLength(0);
  });

  it('conta a mesma página uma vez dentro de 15 s', () => {
    activityTracker.startSession('11111111-1111-4111-8111-111111111111');
    activityTracker.pageView('/aluno');
    activityTracker.pageView('/aluno');
    activityTracker.pageView('/aluno?tab=aulas');

    // A primeira página entra sozinha no início da sessão; o que se mede aqui
    // é o que vier depois.
    const paths = activityTracker
      .__queue()
      .map((event) => event.path)
      .filter((path) => path === '/aluno' || path === '/aluno?tab=aulas');
    expect(paths).toEqual(['/aluno', '/aluno?tab=aulas']);
  });

  it('atribui a página à sessão e ao utilizador certos', () => {
    activityTracker.startSession('22222222-2222-4222-8222-222222222222');
    activityTracker.pageView('/admin');

    const event = activityTracker.__queue().find((item) => item.path === '/admin');
    expect(event).toBeDefined();
    expect(event?.event_type).toBe('PAGE_VIEW');
    expect(event?.user_id).toBe('22222222-2222-4222-8222-222222222222');
    expect(event?.session_id).toMatch(/^[0-9a-f-]{36}$/);
  });
});

describe('envio', () => {
  it('junta os acontecimentos num só pedido', async () => {
    activityTracker.startSession('33333333-3333-4333-8333-333333333333');
    insert.mockClear(); // a entrada da sessão sai sozinha, logo no início
    activityTracker.pageView('/');
    activityTracker.pageView('/cursos');

    const done = await flush();

    expect(done).toBe(true);
    expect(insert).toHaveBeenCalledTimes(1);
    expect(insert.mock.calls[0][0]).toHaveLength(2);
    expect(activityTracker.__queue()).toHaveLength(0);
  });

  it('não tenta enviar sem rede e guarda a fila para depois', async () => {
    setOnline(false);
    try {
      activityTracker.startSession('44444444-4444-4444-8444-444444444444');
      activityTracker.pageView('/aluno');

      const done = await flush();
      expect(done).toBe(false);
      expect(insert).not.toHaveBeenCalled();
      // A entrada da sessão e a página ficam à espera de rede.
      expect(activityTracker.__queue()).toHaveLength(2);

      // Quando a rede volta, sai tudo de uma vez.
      setOnline(true);
      expect(await flush()).toBe(true);
      expect(insert).toHaveBeenCalledTimes(1);
    } finally {
      setOnline(true);
    }
  });

  it('devolve à fila quando o servidor recusa, sem crescer sem limite', async () => {
    insert.mockResolvedValue({ error: { message: 'permission denied', code: '42501' } });
    activityTracker.startSession('55555555-5555-4555-8555-555555555555');

    for (let index = 0; index < 200; index += 1) {
      activityTracker.lessonOpen(`00000000-0000-4000-8000-${String(index).padStart(12, '0')}`);
    }

    await flush();
    expect(activityTracker.__queue().length).toBeLessThanOrEqual(120);
  });

  it('terminar a sessão limpa o identificador — o que vier depois não é desta sessão', async () => {
    activityTracker.startSession('66666666-6666-4666-8666-666666666666');
    activityTracker.pageView('/aluno');
    await activityTracker.endSession();

    activityTracker.pageView('/admin');
    expect(activityTracker.__queue()).toHaveLength(0);
  });
});
