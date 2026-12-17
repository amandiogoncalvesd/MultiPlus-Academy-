/**
 * Kwanza sem cêntimos e com ponto de milhar: `450000` → `450.000 Kz`.
 *
 * A academia trabalha com valores redondos em kwanzas; mostrar `450000.00`
 * num cartão de curso só ocupa espaço. Valores ausentes devolvem `null` em vez
 * de zero: um curso sem preço definido não custa zero, custa «a combinar».
 */
export function formatKz(value: number | string | null | undefined): string | null {
  if (value === null || value === undefined || value === '') return null;
  const amount = typeof value === 'number' ? value : Number.parseFloat(value);
  if (!Number.isFinite(amount)) return null;
  const rounded = Math.round(amount);
  return `${rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')} Kz`;
}

/**
 * O contrário de `formatKz`: lê o que a pessoa escreveu e devolve kwanzas.
 *
 * Aceita `450.000`, `450 000`, `450000` e `450.000,50` — o ponto é milhar e a
 * vírgula é decimal, como se escreve aqui. Devolve `null` quando não há número
 * nenhum: um campo vazio não é um curso grátis.
 */
export function parseKz(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined) return null;
  if (typeof value === 'number') return Number.isFinite(value) ? Math.round(value) : null;

  const cleaned = value
    .replace(/kz/i, '')
    .replace(/\s/g, '')
    .replace(/\.(?=\d{3}(\D|$))/g, '')
    .replace(',', '.')
    .replace(/[^\d.]/g, '');

  if (!cleaned || cleaned === '.') return null;
  const amount = Number.parseFloat(cleaned);
  return Number.isFinite(amount) ? Math.round(amount) : null;
}
