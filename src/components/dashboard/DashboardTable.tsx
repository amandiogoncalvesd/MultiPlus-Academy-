import React, { useState, useMemo } from 'react';

export interface TableColumn<T = any> {
  key: string;
  label: string;
  width?: string;
  render?: (row: T, index: number) => React.ReactNode;
  align?: 'left' | 'center' | 'right';
}

export interface DashboardTableProps<T = any> {
  columns: TableColumn<T>[];
  data: T[];
  title?: string;
  subtitle?: string;
  emptyMessage?: string;
  className?: string;
  searchable?: boolean;
  searchPlaceholder?: string;
}

export default function DashboardTable<T = any>({
  columns,
  data,
  title,
  subtitle,
  emptyMessage = 'Nenhum dado encontrado.',
  className = '',
  searchable = true,
  searchPlaceholder = 'Pesquisar...',
}: DashboardTableProps<T>) {
  const [query, setQuery] = useState('');
  const filtered = useMemo(() => {
    if (!searchable || !query.trim()) return data;
    const q = query.toLowerCase();
    return data.filter((row: any) =>
      columns.some((col) => {
        const val = row[col.key];
        const text = typeof val === 'string' || typeof val === 'number' ? String(val) : '';
        return text.toLowerCase().includes(q);
      })
    );
  }, [data, query, columns, searchable]);

  return (
    <section className={`rounded-3xl border border-[#EAE6DF] bg-white shadow-xs dark:border-ink-750 dark:bg-ink-900 ${className}`.trim()} aria-label={title || 'Tabela'}>
      {(title || subtitle || searchable) && (
        <div className="flex flex-col gap-3 border-b border-[#EAE6DF] px-5 py-4 dark:border-ink-750 sm:flex-row sm:items-center sm:justify-between">
          <div>
            {title && <h3 className="font-serif text-lg font-semibold text-ink-900 dark:text-white">{title}</h3>}
            {subtitle && <p className="text-xs text-muted-strong">{subtitle}</p>}
          </div>
          {searchable && (
            <label className="relative w-full sm:max-w-sm">
              <span className="sr-only">Pesquisar</span>
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full rounded-xl border border-cream-250 bg-cream-200 pl-9 pr-3 py-2 text-xs focus:border-accent focus:ring-2 focus:ring-accent/10 transition dark:border-ink-750 dark:bg-ink-950 dark:text-white"
              />
              <svg className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-strong" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            </label>
          )}
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-xs">
          <thead className="bg-cream-200 text-muted-strong dark:bg-ink-950">
            <tr className="border-b border-[#EAE6DF] dark:border-ink-750">
              {columns.map((col) => (
                <th key={col.key} className={`px-4 py-3 text-left font-mono text-2xs font-bold uppercase tracking-[.14em] ${col.align === 'center' ? 'text-center' : col.align === 'right' ? 'text-right' : ''}`.trim()} style={col.width ? { width: col.width } : {}}>
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-cream-250 dark:divide-ink-750">
            {filtered.length === 0 ? (
              <tr><td colSpan={columns.length} className="px-4 py-10 text-center text-sm text-muted-strong">{emptyMessage}</td></tr>
            ) : (
              filtered.map((row: any, idx: number) => (
                <tr key={idx} className="transition hover:bg-cream-200 dark:hover:bg-ink-950/60">
                  {columns.map((col) => (
                    <td key={col.key} className={`px-4 py-3 text-sm text-ink-900 dark:text-white ${col.align === 'center' ? 'text-center' : col.align === 'right' ? 'text-right' : ''}`.trim()}>
                      {col.render ? col.render(row, idx) : <span className="truncate block max-w-[200px]">{String(row[col.key] ?? '')}</span>}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
