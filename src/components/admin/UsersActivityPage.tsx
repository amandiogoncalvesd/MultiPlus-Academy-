import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Clock3,
  Eye,
  GraduationCap,
  MousePointerClick,
  Users2,
} from 'lucide-react';
import DashboardMetrics from '../dashboard/DashboardMetrics';
import ChartFrame from '../charts/ChartFrame';
import TrendChart from '../charts/TrendChart';
import BarsChart from '../charts/BarsChart';
import DonutChart from '../charts/DonutChart';
import RankBars from '../charts/RankBars';
import { useChartPalette } from '../charts/palette';
import { ErrorState, Skeleton } from '../ui/States';
import { analyticsService } from '../../services/supabase/analyticsService';
import {
  describeAnalyticsError,
  formatDay,
  formatDuration,
  formatRelative,
  type Overview,
} from '../../lib/admin/insights';

interface Props {
  /** Abre a ficha completa de uma pessoa (a partir do ranking). */
  onOpenUser: (userId: string, name: string) => void;
  onNavigate: (tab: string) => void;
}

const PERIODS = [
  { days: 7, label: '7 dias' },
  { days: 30, label: '30 dias' },
  { days: 90, label: '90 dias' },
];

const ROLE_LABEL: Record<string, string> = {
  ALUNO: 'Alunos',
  PROFESSOR: 'Professores',
  ADMIN: 'Administração',
};

/**
 * O retrato da academia no período escolhido.
 *
 * Todos os números vêm de `activity_events` (o que aconteceu) e das tabelas
 * académicas (quem existe, quem está matriculado). Nada é estimado: quando não
 * há registos, o cartão diz «ainda não há registos» em vez de desenhar uma linha
 * a zero — que é indistinguível de «ninguém aparece».
 */
export default function UsersActivityPage({ onOpenUser, onNavigate }: Props) {
  const palette = useChartPalette();
  const [days, setDays] = useState(30);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState('');
  const [overview, setOverview] = useState<Overview | null>(null);

  const load = useCallback(async () => {
    setStatus('loading');
    setError('');
    try {
      const data = await analyticsService.getOverview(days);
      setOverview(data);
      setStatus('ready');
    } catch (readError) {
      setError(describeAnalyticsError(readError));
      setStatus('error');
    }
  }, [days]);

  useEffect(() => {
    void load();
  }, [load]);

  const dailyData = useMemo(
    () =>
      (overview?.daily ?? []).map((point) => ({
        label: formatDay(point.day),
        sessions: point.sessions,
        users: point.users,
      })),
    [overview],
  );

  const hourData = useMemo(
    () =>
      (overview?.hours ?? []).map((point) => ({
        hour: `${String(point.hour).padStart(2, '0')}h`,
        events: point.count,
      })),
    [overview],
  );

  const roleSlices = useMemo(
    () =>
      (overview?.roles ?? []).map((role, index) => ({
        label: ROLE_LABEL[role.role] ?? role.role,
        value: role.users,
        colorIndex: index,
      })),
    [overview],
  );

  const hasAnyEvent = (overview?.totals.events ?? 0) > 0;

  if (status === 'error') {
    return (
      <ErrorState
        title="Não foi possível ler a actividade"
        description={error}
        onRetry={() => void load()}
      />
    );
  }

  const totals = overview?.totals;

  return (
    <div className="mx-auto max-w-[1440px] space-y-5 text-left">
      <section className="ledger-panel p-5 sm:p-6">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <p className="ledger-eyebrow">Observatório</p>
            <h1 className="mt-2 font-serif text-2xl font-semibold text-ink-900 dark:text-white">
              Actividade da academia
            </h1>
            <p className="mt-2 max-w-prose text-sm leading-relaxed text-muted-strong">
              Quem entra, quando entra, o que abre e quanto tempo fica. Cada linha vem de um
              acontecimento registado no momento em que aconteceu — não é uma estimativa.
            </p>
          </div>
          <div
            role="group"
            aria-label="Período em análise"
            className="flex shrink-0 rounded-xl border border-cream-250 p-1 dark:border-ink-750"
          >
            {PERIODS.map((period) => (
              <button
                key={period.days}
                type="button"
                onClick={() => setDays(period.days)}
                aria-pressed={days === period.days}
                className={`min-h-9 rounded-lg px-3 text-xs font-semibold transition-colors ${
                  days === period.days
                    ? 'bg-ink-900 text-cream-100 dark:bg-gold-400 dark:text-ink-900'
                    : 'text-muted-strong hover:bg-cream-150 dark:hover:bg-ink-800'
                }`}
              >
                {period.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {status === 'loading' && !overview ? (
        <div className="space-y-5" aria-busy="true">
          <span className="sr-only">A carregar a actividade da academia…</span>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="ledger-panel p-5">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="mt-4 h-7 w-14" />
              </div>
            ))}
          </div>
          <div className="grid gap-5 xl:grid-cols-3">
            <div className="ledger-panel p-5 xl:col-span-2">
              <Skeleton className="h-[240px] w-full" />
            </div>
            <div className="ledger-panel p-5">
              <Skeleton className="h-[240px] w-full" />
            </div>
          </div>
        </div>
      ) : (
        <>
          <DashboardMetrics
            label="Indicadores de utilização"
            columns={4}
            metrics={[
              {
                label: 'Sessões',
                value: totals?.sessions ?? 0,
                detail: `Entradas distintas nos últimos ${days} dias`,
                icon: <MousePointerClick size={18} aria-hidden="true" />,
              },
              {
                label: 'Pessoas activas',
                value: totals?.activeUsers ?? 0,
                detail: `de ${totals?.registered ?? 0} contas registadas`,
                icon: <Users2 size={18} aria-hidden="true" />,
              },
              {
                label: 'Páginas abertas',
                value: totals?.pageViews ?? 0,
                detail: 'Cada ecrã visitado, sem repetir cliques',
                icon: <Eye size={18} aria-hidden="true" />,
              },
              {
                label: 'Tempo de vídeo',
                value: formatDuration(totals?.videoSeconds ?? 0),
                detail: 'Só o que esteve realmente a reproduzir',
                icon: <Clock3 size={18} aria-hidden="true" />,
              },
            ]}
          />

          <div className="grid gap-5 xl:grid-cols-3">
            <ChartFrame
              className="xl:col-span-2"
              title="Entradas por dia"
              subtitle={`Sessões e pessoas distintas nos últimos ${days} dias`}
              legend={[
                { label: 'Sessões', color: palette.primary },
                { label: 'Pessoas', color: palette.secondary },
              ]}
              loading={status === 'loading'}
              empty={
                hasAnyEvent
                  ? undefined
                  : {
                      message: 'Ainda não há acessos registados neste período',
                      hint: 'O registo começou com esta versão. Assim que alguém entrar na aplicação, esta linha enche-se sozinha.',
                    }
              }
              summary={`Entradas por dia: ${dailyData.map((point) => `${point.label}: ${point.sessions} sessões, ${point.users} pessoas`).join('; ')}`}
              table={{
                columns: ['Dia', 'Sessões', 'Pessoas'],
                rows: dailyData.map((point) => [point.label, point.sessions, point.users]),
              }}
              height={240}
            >
              <TrendChart
                data={dailyData}
                xKey="label"
                height={240}
                series={[
                  { key: 'sessions', label: 'Sessões', colorIndex: 0 },
                  { key: 'users', label: 'Pessoas', colorIndex: 1 },
                ]}
              />
            </ChartFrame>

            <ChartFrame
              title="Quem existe"
              subtitle="Contas por papel"
              loading={status === 'loading'}
              empty={
                roleSlices.length
                  ? undefined
                  : { message: 'Ainda não há contas registadas' }
              }
              summary={`Contas por papel: ${roleSlices.map((slice) => `${slice.label}: ${slice.value}`).join('; ')}`}
              table={{
                columns: ['Papel', 'Contas', 'Activas'],
                rows: (overview?.roles ?? []).map((role) => [
                  ROLE_LABEL[role.role] ?? role.role,
                  role.users,
                  role.active,
                ]),
              }}
              height={200}
            >
              <div className="flex h-full flex-col justify-between">
                <DonutChart
                  data={roleSlices}
                  height={150}
                  centerValue={String(totals?.registered ?? 0)}
                  centerLabel="contas"
                />
                <ul className="mt-2 space-y-1">
                  {roleSlices.map((slice, index) => (
                    <li
                      key={slice.label}
                      className="flex items-center justify-between text-2xs text-muted-strong"
                    >
                      <span className="flex items-center gap-1.5">
                        <span
                          aria-hidden="true"
                          className="inline-block h-2 w-2 rounded-full"
                          style={{ backgroundColor: palette.series[index] }}
                        />
                        {slice.label}
                      </span>
                      <span className="font-mono font-bold text-ink-900 dark:text-cream-100">
                        {slice.value}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </ChartFrame>
          </div>

          <div className="grid gap-5 xl:grid-cols-2">
            <ChartFrame
              title="A que horas usam"
              subtitle="Acontecimentos por hora do dia (hora local de quem usa)"
              loading={status === 'loading'}
              empty={
                hasAnyEvent
                  ? undefined
                  : { message: 'Sem acontecimentos para distribuir por horas' }
              }
              summary={`Hora de maior uso: ${hourData.reduce(
                (best, point) => (point.events > best.events ? point : best),
                { hour: '—', events: 0 },
              ).hour}`}
              table={{
                columns: ['Hora', 'Acontecimentos'],
                rows: hourData.filter((point) => point.events > 0).map((point) => [point.hour, point.events]),
              }}
              height={240}
            >
              <BarsChart
                data={hourData}
                xKey="hour"
                height={240}
                series={[{ key: 'events', label: 'Acontecimentos', colorIndex: 0 }]}
                formatLabel={(value: string) => (value.endsWith('h') ? value : `${value}h`)}
              />
            </ChartFrame>

            <ChartFrame
              title="Quem mais usa"
              subtitle={`Sessões nos últimos ${days} dias — abra para ver a ficha`}
              loading={status === 'loading'}
              empty={
                overview?.topUsers.length
                  ? undefined
                  : { message: 'Ainda não há atividade por pessoa', hint: 'As contas aparecem aqui depois da primeira entrada.' }
              }
              height={240}
            >
              <RankBars
                unit="sessões"
                items={(overview?.topUsers ?? []).map((user) => ({
                  label: user.name,
                  value: user.sessions,
                  detail: formatRelative(user.lastSeen),
                  onSelect: () => onOpenUser(user.userId, user.name),
                }))}
              />
            </ChartFrame>
          </div>

          <section className="ledger-panel p-5" aria-label="Cursos e progresso">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="font-serif text-lg font-semibold text-ink-900 dark:text-white">
                  Cursos
                </h2>
                <p className="mt-1 text-xs text-muted-strong">
                  Matrículas activas, aulas publicadas e conclusões registadas.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('cursos')}
                className="ledger-secondary inline-flex items-center gap-2 text-xs"
              >
                <BookOpen size={14} aria-hidden="true" />
                Gerir cursos
              </button>
            </div>

            {overview?.courses.length ? (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[620px] text-left text-sm">
                  <caption className="sr-only">Progresso por curso</caption>
                  <thead>
                    <tr className="text-2xs text-muted-strong">
                      <th scope="col" className="py-2 pr-3 font-semibold">Curso</th>
                      <th scope="col" className="py-2 pr-3 font-semibold">Alunos</th>
                      <th scope="col" className="py-2 pr-3 font-semibold">Aulas</th>
                      <th scope="col" className="py-2 pr-3 font-semibold">Concluídas</th>
                      <th scope="col" className="py-2 font-semibold">Progresso médio</th>
                    </tr>
                  </thead>
                  <tbody>
                    {overview.courses.map((course) => (
                      <tr
                        key={course.courseId}
                        className="border-t border-cream-250 dark:border-ink-750"
                      >
                        <th scope="row" className="py-2.5 pr-3 font-semibold text-ink-900 dark:text-cream-100">
                          {course.title}
                        </th>
                        <td className="py-2.5 pr-3 text-muted-strong">{course.students}</td>
                        <td className="py-2.5 pr-3 text-muted-strong">{course.lessons}</td>
                        <td className="py-2.5 pr-3 text-muted-strong">{course.lessonsCompleted}</td>
                        <td className="py-2.5">
                          {course.averageProgress === null ? (
                            <span className="text-2xs text-muted-strong">Sem dados</span>
                          ) : (
                            <span className="flex items-center gap-2">
                              <span className="h-1.5 w-24 overflow-hidden rounded-full bg-cream-150 dark:bg-ink-800">
                                <span
                                  className="block h-full rounded-full bg-accent"
                                  style={{ width: `${Math.min(course.averageProgress, 100)}%` }}
                                />
                              </span>
                              <span className="font-mono text-2xs text-ink-900 dark:text-cream-100">
                                {course.averageProgress}%
                              </span>
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="mt-4 rounded-xl border border-dashed border-cream-250 px-4 py-6 text-center dark:border-ink-750">
                <GraduationCap
                  size={22}
                  aria-hidden="true"
                  className="mx-auto text-muted-strong"
                />
                <p className="mt-2 text-sm font-semibold text-ink-900 dark:text-cream-100">
                  Ainda não há cursos criados
                </p>
                <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-muted-strong">
                  Sem cursos não há matrículas nem aulas para medir. O primeiro curso abre esta
                  tabela.
                </p>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
