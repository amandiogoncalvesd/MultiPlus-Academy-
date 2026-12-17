import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { savedLabel, timeAgo, autosaveUrgency } from './autosave';
import { useAutosave } from '../../hooks/useAutosave';

describe('timeAgo', () => {
  const now = new Date('2026-12-17T12:00:00Z').getTime();

  it('diz «agora mesmo» nos primeiros segundos', () => {
    expect(timeAgo(now - 5_000, now)).toBe('agora mesmo');
    expect(timeAgo(now, now)).toBe('agora mesmo');
  });

  it('conta minutos, horas e dias', () => {
    expect(timeAgo(now - 2 * 60_000, now)).toBe('há 2 min');
    expect(timeAgo(now - 3 * 3_600_000, now)).toBe('há 3 h');
    expect(timeAgo(now - 25 * 3_600_000, now)).toBe('ontem');
    expect(timeAgo(now - 3 * 86_400_000, now)).toBe('há 3 dias');
  });
});

describe('savedLabel', () => {
  const now = 1_700_000_000_000;

  it('não diz nada quando ainda não se tocou em nada', () => {
    expect(savedLabel({ status: 'idle' }, now)).toBe('');
  });

  it('descreve cada estado por palavras', () => {
    expect(savedLabel({ status: 'dirty' }, now)).toBe('Alterações por guardar');
    expect(savedLabel({ status: 'saving' }, now)).toBe('A guardar…');
    expect(savedLabel({ status: 'saved', at: now - 120_000 }, now)).toBe('Guardado há 2 min');
  });

  it('o erro diz o que aconteceu e o que fazer', () => {
    const label = savedLabel({ status: 'error', at: now - 60_000 }, now);
    expect(label).toMatch(/Não foi possível guardar/);
    expect(label).toMatch(/Tente outra vez/);
  });

  it('só o erro interrompe os leitores de ecrã', () => {
    expect(autosaveUrgency({ status: 'saved', at: now })).toBe('polite');
    expect(autosaveUrgency({ status: 'saving' })).toBe('polite');
    expect(autosaveUrgency({ status: 'error', at: now })).toBe('assertive');
  });
});

describe('useAutosave', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('espera pela pausa antes de escrever, e diz que guardou', async () => {
    const save = vi.fn().mockResolvedValue(undefined);
    const { result, rerender } = renderHook(
      ({ value }) => useAutosave({ value, enabled: true, save, delay: 1000 }),
      { initialProps: { value: { title: 'Aula 1' } } },
    );

    rerender({ value: { title: 'Aula 1B' } });
    expect(result.current.state.status).toBe('dirty');
    expect(save).not.toHaveBeenCalled();

    await act(async () => {
      vi.advanceTimersByTime(1000);
    });

    expect(save).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenCalledWith({ title: 'Aula 1B' });
    expect(result.current.state.status).toBe('saved');
  });

  it('duas teclas seguidas dão uma escrita só, com o último valor', async () => {
    const save = vi.fn().mockResolvedValue(undefined);
    const { rerender } = renderHook(
      ({ value }) => useAutosave({ value, enabled: true, save, delay: 1000 }),
      { initialProps: { value: { title: 'A' } } },
    );

    rerender({ value: { title: 'AB' } });
    await act(async () => {
      vi.advanceTimersByTime(400);
    });
    rerender({ value: { title: 'ABC' } });
    await act(async () => {
      vi.advanceTimersByTime(1000);
    });

    expect(save).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenCalledWith({ title: 'ABC' });
  });

  it('não escreve quando está desligado', async () => {
    const save = vi.fn().mockResolvedValue(undefined);
    const { result } = renderHook(() =>
      useAutosave({ value: { title: 'Aula nova' }, enabled: false, save, delay: 100 }),
    );

    await act(async () => {
      vi.advanceTimersByTime(500);
    });

    expect(save).not.toHaveBeenCalled();
    expect(result.current.state.status).toBe('idle');
  });

  it('falhar não apaga o trabalho: fica o erro à vista', async () => {
    const save = vi.fn().mockRejectedValue(new Error('sem rede'));
    const { result } = renderHook(() =>
      useAutosave({ value: { title: 'A' }, enabled: true, save, delay: 100 }),
    );

    await act(async () => {
      vi.advanceTimersByTime(100);
    });

    expect(result.current.state.status).toBe('error');
  });

  it('flush escreve já, sem esperar pelo temporizador', async () => {
    const save = vi.fn().mockResolvedValue(undefined);
    const { result } = renderHook(() =>
      useAutosave({ value: { title: 'A' }, enabled: true, save, delay: 5000 }),
    );

    await act(async () => {
      await result.current.flush();
    });

    expect(save).toHaveBeenCalledWith({ title: 'A' });
  });
});
