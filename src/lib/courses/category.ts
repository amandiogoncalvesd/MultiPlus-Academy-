/**
 * Categorias de curso.
 *
 * A categoria deixou de ser uma lista escrita no código (eram três, de direito e
 * petróleo, que não vinham de lado nenhum). Passa a ser uma linha na tabela
 * `course_categories`, criada por quem dá aulas e partilhada com os restantes —
 * por isso o que aqui se decide é sobretudo **quando é que dois nomes são o
 * mesmo nome**.
 */

export const CATEGORY_NAME_MAX = 60;

/** Um nome como a pessoa o escreveu, mas sem espaços a mais nem quebras. */
export function normalizeCategoryName(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim().slice(0, CATEGORY_NAME_MAX);
}

/** Chave de comparação: sem maiúsculas nem acentos. */
export function categoryKey(name: string): string {
  return normalizeCategoryName(name)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export type CategoryCheck =
  | { ok: true; name: string }
  | { ok: false; error: string };

/**
 * Valida um nome novo contra os que já existem.
 *
 * «Inglês jurídico» e «ingles juridico» são a mesma categoria — deixar entrar as
 * duas parte a lista em duplicados que ninguém consegue distinguir na hora de
 * escolher.
 */
export function checkNewCategory(raw: string, existing: string[]): CategoryCheck {
  const name = normalizeCategoryName(raw);
  if (!name) return { ok: false, error: 'Escreva o nome da categoria.' };
  if (name.length < 3) return { ok: false, error: 'O nome da categoria é curto demais.' };

  const key = categoryKey(name);
  const duplicate = existing.some((other) => categoryKey(other) === key);
  if (duplicate) return { ok: false, error: 'Já existe uma categoria com esse nome.' };

  return { ok: true, name };
}

/** Lista para o seletor: ordem alfabética portuguesa, sem repetidos. */
export function sortCategoryNames(names: string[]): string[] {
  const seen = new Set<string>();
  const unique: string[] = [];
  for (const name of names) {
    const key = categoryKey(name);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    unique.push(normalizeCategoryName(name));
  }
  return unique.sort((a, b) => a.localeCompare(b, 'pt'));
}
