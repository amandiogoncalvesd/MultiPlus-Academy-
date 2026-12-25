export interface HeatCell {
  weekday: number; // 1 = segunda … 7 = domingo
  hour: number; // 0 … 23
  count: number;
}

interface ActivityHeatmapProps {
  cells: HeatCell[];
  /** Nome curto dos dias, começando em segunda. */
  weekdays?: string[];
}

const DIAS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

/**
 * Quando é que a pessoa usa a aplicação: dia da semana × hora.
 *
 * Cada célula é um número de acontecimentos, e a cor é só o reforço. Quem tem
 * dificuldade em distinguir tons continua a poder ler os números (a versão
 * acessível em «Ver os números» da moldura) e a intensidade relativa é também
 * dada pela opacidade, não por um tom diferente.
 *
 * É o gráfico que responde a «a que horas ele estuda?» — uma pergunta que uma
 * série diária não consegue responder, porque soma noites e madrugadas no
 * mesmo ponto.
 */
export default function ActivityHeatmap({ cells, weekdays = DIAS }: ActivityHeatmapProps) {
  const byKey = new Map(cells.map((cell) => [`${cell.weekday}-${cell.hour}`, cell.count]));
  const max = Math.max(...cells.map((cell) => cell.count), 1);
  const hours = Array.from({ length: 24 }, (_, index) => index);

  return (
    <div className="overflow-x-auto">
      <div className="min-w-[520px]">
        <div className="flex">
          <span className="w-9 shrink-0" aria-hidden="true" />
          {hours.map((hour) => (
            <span
              key={hour}
              className="flex-1 text-center font-mono text-[9px] leading-4 text-muted-strong"
            >
              {hour % 3 === 0 ? String(hour).padStart(2, '0') : ''}
            </span>
          ))}
        </div>
        {weekdays.map((label, index) => {
          const weekday = index + 1;
          return (
            <div key={label} className="mt-1 flex items-center">
              <span className="w-9 shrink-0 text-2xs text-muted-strong">{label}</span>
              <div className="flex flex-1 gap-[2px]">
                {hours.map((hour) => {
                  const count = byKey.get(`${weekday}-${hour}`) ?? 0;
                  const ratio = count / max;
                  const level = count === 0 ? 0 : ratio <= 0.25 ? 1 : ratio <= 0.5 ? 2 : ratio <= 0.75 ? 3 : 4;
                  return (
                    <span
                      key={hour}
                      data-level={level}
                      title={`${label}, ${String(hour).padStart(2, '0')}h — ${count} acontecimento(s)`}
                      className="mp-heat h-4 flex-1 rounded-[3px]"
                    />
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
      <p className="mt-2 text-2xs text-muted-strong">
        Mais escuro = mais acontecimentos. Cada célula é um dia da semana a uma hora do dia.
      </p>
    </div>
  );
}
