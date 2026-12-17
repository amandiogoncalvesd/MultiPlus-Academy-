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
