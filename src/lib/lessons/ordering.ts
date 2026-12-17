/**
 * Ordem das aulas.
 *
 * A lista do construtor numerava as aulas pelo índice da resposta da base de
 * dados («AULA #1, #2…») e não tinha forma de as mover: a ordem era o que
 * tivesse saído da consulta. A coluna `ordem` existia, mas ninguém a escrevia.
 *
 * Aqui a aritmética é pura e testável: mover um item e renumerar de 1 a n,
 * devolvendo só o que muda — para não escrever n linhas quando se move uma.
 */

export type Ordered = { id: string; ordem: number };

/** Move um item dentro da lista. Índices fora do intervalo devolvem a lista. */
export function moveItem<T>(items: T[], from: number, to: number): T[] {
  if (from === to) return items;
  if (from < 0 || from >= items.length) return items;
  if (to < 0 || to >= items.length) return items;

  const next = [...items];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  return next;
}

/**
 * A mesma mudança, vista como escritas na base de dados: `ordem` a começar em 1,
 * só para as linhas cujo número mudou.
 */
export function reorderUpdates<T extends Ordered>(
  items: T[],
  from: number,
  to: number,
): { items: T[]; updates: Array<{ id: string; ordem: number }> } {
  const moved = moveItem(items, from, to);
  const updates: Array<{ id: string; ordem: number }> = [];

  moved.forEach((item, index) => {
    const ordem = index + 1;
    if (item.ordem !== ordem) updates.push({ id: item.id, ordem });
  });

  return { items: moved.map((item, index) => ({ ...item, ordem: index + 1 })), updates };
}

/** O botão «subir» não existe no primeiro, «descer» não existe no último. */
export function canMove(index: number, direction: 'up' | 'down', length: number): boolean {
  if (length < 2) return false;
  if (direction === 'up') return index > 0;
  return index < length - 1;
}

/** Texto do controlo, com o nome da aula: «Mover Aula 3 para cima». */
export function moveLabel(title: string, direction: 'up' | 'down'): string {
  return `Mover ${title || 'esta aula'} para ${direction === 'up' ? 'cima' : 'baixo'}`;
}
