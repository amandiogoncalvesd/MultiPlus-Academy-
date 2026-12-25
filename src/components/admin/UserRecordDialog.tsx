import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  CalendarClock,
  Download,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  KeyRound,
  Loader2,
  Mail,
  MonitorSmartphone,
  Phone,
  Send,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { supabase } from '../../lib/supabase/client';
import { invokeFunction } from '../../lib/supabase/invoke';
import { analyticsService } from '../../services/supabase/analyticsService';
import {
  describeAnalyticsError,
  describeEvent,
  describePath,
  eventsToCsv,
  formatDateTime,
  formatDay,
  formatDuration,
  formatRelative,
  type UserInsights,
} from '../../lib/admin/insights';
import { useDialog } from '../../hooks/useDialog';
import { useToast } from '../ui/Toast';
import { ErrorState, Skeleton } from '../ui/States';
import ChartFrame from '../charts/ChartFrame';
import TrendChart from '../charts/TrendChart';
import ActivityHeatmap, { type HeatCell } from '../charts/ActivityHeatmap';
import DonutChart from '../charts/DonutChart';
import ConfirmDialog from './ConfirmDialog';

type Section = 'resumo' | 'acessos' | 'aulas' | 'academico' | 'gestao';

interface Props {
  userId: string;
  fallbackName?: string;
  onClose: () => void;
  /** Avisa a página para recarregar a tabela depois de uma alteração. */
  onChanged?: () => void;
}

interface CourseOption {
  id: string;
  title: string;
  status: string | null;
}

const SECTIONS: { id: Section; label: string }[] = [
  { id: 'resumo', label: 'Resumo' },
  { id: 'acessos', label: 'Acessos' },
  { id: 'aulas', label: 'Aulas' },
  { id: 'academico', label: 'Académico' },
  { id: 'gestao', label: 'Gestão' },
];

const ROLE_LABEL: Record<string, string> = {
  ALUNO: 'Aluno',
  PROFESSOR: 'Professor',
  ADMIN: 'Administrador',
};

const PERIODS = [7, 30, 90] as const;
const PAGE_SIZE = 12;

const initials = (name: string) =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('') || 'U';

/**
 * A ficha individual.
 *
 * É a resposta ao pedido «gerir cada utilizador individualmente»: um só painel
 * com o perfil, o que fez e quando, os cursos em que está, as aulas que viu (e
 * as que não viu), as notas, as presenças — e as acções de gestão.
 *
 * O que **não** está aqui, por decisão: a palavra-passe. Nem a administração a
 * vê nem a repõe; pode apenas pedir que a pessoa a troque no próximo acesso.
 * Tudo o que esta ficha mostra vem de funções SQL que confirmam o papel de
 * administração e nunca devolvem credenciais — a `auth.users` só é tocada para
 * ler `last_sign_in_at`.
 */
export default function UserRecordDialog({ userId, fallbackName, onClose, onChanged }: Props) {
  const panelRef = useRef<HTMLDivElement>(null);
  useDialog(true, onClose, panelRef);
  const toast = useToast();

  const [section, setSection] = useState<Section>('resumo');
  const [days, setDays] = useState<number>(30);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState('');
  const [insights, setInsights] = useState<UserInsights | null>(null);
  const [matrix, setMatrix] = useState<HeatCell[]>([]);
  const [courses, setCourses] = useState<CourseOption[]>([]);
  const [busy, setBusy] = useState('');

  const [eventFilter, setEventFilter] = useState<'all' | 'SESSION_START' | 'PAGE_VIEW' | 'LESSON_OPEN'>(
    'all',
  );
  const [page, setPage] = useState(0);

  const [roleDraft, setRoleDraft] = useState('');
  const [noticeText, setNoticeText] = useState('');
  const [courseDraft, setCourseDraft] = useState('');
  const [confirm, setConfirm] = useState<null | 'suspend' | 'activate' | 'delete' | 'require-password'>(
    null,
  );

  const load = useCallback(async () => {
    setStatus('loading');
    setError('');
    try {
      const [data, cells] = await Promise.all([
        analyticsService.getUserInsights(userId, days),
        analyticsService.getHourMatrix(userId, days).catch(() => [] as HeatCell[]),
      ]);
      setInsights(data);
      setMatrix(cells);
      setRoleDraft(data.profile.role);
      setStatus('ready');
    } catch (readError) {
      setError(describeAnalyticsError(readError));
      setStatus('error');
    }
  }, [userId, days]);

  useEffect(() => {
    void load();
  }, [load]);

  // Cursos disponíveis para matricular — lidos uma vez, própria da ficha.
  useEffect(() => {
    let active = true;
    supabase
      .from('courses')
      .select('id, title, status')
      .order('title')
      .then(({ data, error: readError }) => {
        if (!active || readError || !data) return;
        setCourses(
          data.map((row: { id: string; title: string; status: string | null }) => ({
            id: row.id,
            title: row.title,
            status: row.status,
          })),
        );
      });
    return () => {
      active = false;
    };
  }, []);

  const profile = insights?.profile;
  const name = profile?.name ?? fallbackName ?? 'Conta';
  const totals = insights?.totals;

  const dailyData = useMemo(
    () =>
      (insights?.daily ?? []).map((point) => ({
        label: formatDay(point.day),
        sessions: point.sessions,
        pageViews: point.pageViews,
        lessons: point.lessons,
      })),
    [insights],
  );

  const lessonsDonut = useMemo(() => {
    const lessons = insights?.lessons ?? [];
    const completed = lessons.filter((lesson) => lesson.completed).length;
    const opened = lessons.filter((lesson) => lesson.opened && !lesson.completed).length;
    const untouched = lessons.length - completed - opened;
    return [
      { label: 'Concluídas', value: completed, colorIndex: 2 },
      { label: 'Abertas, por concluir', value: opened, colorIndex: 0 },
      { label: 'Por abrir', value: untouched, colorIndex: 1 },
    ].filter((slice) => slice.value > 0);
  }, [insights]);

  const filteredEvents = useMemo(() => {
    const events = insights?.events ?? [];
    return eventFilter === 'all' ? events : events.filter((event) => event.type === eventFilter);
  }, [insights, eventFilter]);

  const pageCount = Math.max(1, Math.ceil(filteredEvents.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount - 1);
  const pageEvents = filteredEvents.slice(
    currentPage * PAGE_SIZE,
    currentPage * PAGE_SIZE + PAGE_SIZE,
  );

  const enrolments = insights?.courses ?? [];
  const availableCourses = courses.filter(
    (course) => !enrolments.some((enrolment) => enrolment.courseId === course.id),
  );

  /* ------------------------------ acções ------------------------------ */

  const setAccountStatus = async (next: 'ACTIVE' | 'SUSPENDED') => {
    setBusy('status');
    try {
      const { error: failure } = await invokeFunction('admin-users', {
        body: { action: 'update-status', id: userId, status: next },
      });
      if (failure) throw failure;
      toast.success(next === 'ACTIVE' ? 'Conta reactivada.' : 'Conta suspensa.');
      setConfirm(null);
      await load();
      onChanged?.();
    } catch (actionError) {
      toast.error(actionError instanceof Error ? actionError.message : 'Não foi possível mudar o estado.');
    } finally {
      setBusy('');
    }
  };

  const changeRole = async () => {
    if (!roleDraft || roleDraft === profile?.role) return;
    setBusy('role');
    try {
      const { error: failure } = await supabase
        .from('users')
        .update({ role: roleDraft })
        .eq('id', userId);
      if (failure) throw failure;
      toast.success(`Papel alterado para ${ROLE_LABEL[roleDraft] ?? roleDraft}.`);
      await load();
      onChanged?.();
    } catch (actionError) {
      toast.error(actionError instanceof Error ? actionError.message : 'Não foi possível mudar o papel.');
    } finally {
      setBusy('');
    }
  };

  const requirePasswordChange = async () => {
    setBusy('password');
    try {
      const { error: failure } = await supabase
        .from('users')
        .update({ must_change_password: true })
        .eq('id', userId);
      if (failure) throw failure;
      toast.success('A pessoa terá de definir uma nova palavra-passe no próximo acesso.');
      setConfirm(null);
      await load();
      onChanged?.();
    } catch (actionError) {
      toast.error(
        actionError instanceof Error ? actionError.message : 'Não foi possível marcar a troca.',
      );
    } finally {
      setBusy('');
    }
  };

  const sendNotice = async () => {
    const text = noticeText.trim();
    if (!text) return;
    setBusy('notice');
    try {
      const { error: failure } = await supabase
        .from('notifications')
        .insert({ user_id: userId, text, type: 'info' });
      if (failure) throw failure;
      toast.success('Aviso enviado para a conta.');
      setNoticeText('');
    } catch (actionError) {
      toast.error(actionError instanceof Error ? actionError.message : 'Não foi possível enviar o aviso.');
    } finally {
      setBusy('');
    }
  };

  const enrol = async () => {
    if (!courseDraft) return;
    setBusy('enrol');
    try {
      const { error: failure } = await supabase.from('enrollments').insert({
        student_id: userId,
        course_id: courseDraft,
        status: 'ACTIVE',
      });
      if (failure) throw failure;
      toast.success('Matrícula criada.');
      setCourseDraft('');
      await load();
      onChanged?.();
    } catch (actionError) {
      toast.error(actionError instanceof Error ? actionError.message : 'Não foi possível matricular.');
    } finally {
      setBusy('');
    }
  };

  const unenrol = async (courseId: string) => {
    setBusy(`unenrol-${courseId}`);
    try {
      const { error: failure } = await supabase
        .from('enrollments')
        .delete()
        .eq('student_id', userId)
        .eq('course_id', courseId);
      if (failure) throw failure;
      toast.success('Matrícula removida.');
      await load();
      onChanged?.();
    } catch (actionError) {
      toast.error(actionError instanceof Error ? actionError.message : 'Não foi possível remover.');
    } finally {
      setBusy('');
    }
  };

  const deleteAccount = async () => {
    setBusy('delete');
    try {
      const { error: failure } = await invokeFunction('admin-users', {
        body: { action: 'delete', id: userId },
      });
      if (failure) throw failure;
      toast.success('Conta apagada.');
      onChanged?.();
      onClose();
    } catch (actionError) {
      toast.error(actionError instanceof Error ? actionError.message : 'Não foi possível apagar a conta.');
    } finally {
      setBusy('');
    }
  };

  /* ------------------------------ render ------------------------------ */

  return (
    <div className="fixed inset-0 z-[95] flex justify-end">
      <button
        type="button"
        onClick={onClose}
        aria-label="Fechar a ficha do utilizador"
        className="absolute inset-0 cursor-default bg-ink-900/55 backdrop-blur-sm"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="user-record-title"
        tabIndex={-1}
        className="relative flex h-full w-full max-w-3xl flex-col overflow-hidden bg-white shadow-2xl dark:bg-ink-900"
      >
        {/* Cabeçalho */}
        <div className="border-b border-cream-250 px-5 py-4 dark:border-ink-750 sm:px-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              {profile?.avatar ? (
                <img
                  src={profile.avatar}
                  alt=""
                  className="h-12 w-12 shrink-0 rounded-full object-cover"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-cream-150 text-sm font-bold text-accent dark:bg-ink-800 dark:text-gold-400"
                >
                  {initials(name)}
                </span>
              )}
              <div className="min-w-0">
                <h2
                  id="user-record-title"
                  className="truncate font-serif text-lg font-semibold text-ink-900 dark:text-white"
                >
                  {name}
                </h2>
                <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-2xs text-muted-strong">
                  <span className="truncate">{profile?.email || '—'}</span>
                  {profile && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">{ROLE_LABEL[profile.role] ?? profile.role}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          profile.status === 'ACTIVE'
                            ? 'text-emerald-700 dark:text-emerald-300'
                            : 'text-rose-700 dark:text-rose-300'
                        }
                      >
                        {profile.status === 'ACTIVE' ? 'Com acesso' : 'Suspenso'}
                      </span>
                    </>
                  )}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar"
              className="rounded-lg p-2 text-muted-strong hover:bg-cream-150 dark:hover:bg-ink-800"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div
              role="tablist"
              aria-label="Secções da ficha"
              className="flex flex-wrap gap-1 rounded-xl border border-cream-250 p-1 dark:border-ink-750"
            >
              {SECTIONS.map((item) => (
                <button
                  key={item.id}
                  role="tab"
                  id={`user-tab-${item.id}`}
                  aria-selected={section === item.id}
                  aria-controls={`user-panel-${item.id}`}
                  tabIndex={section === item.id ? 0 : -1}
                  type="button"
                  onClick={() => setSection(item.id)}
                  onKeyDown={(event) => {
                    const index = SECTIONS.findIndex((entry) => entry.id === section);
                    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
                      event.preventDefault();
                      const next =
                        (index + (event.key === 'ArrowRight' ? 1 : SECTIONS.length - 1)) %
                        SECTIONS.length;
                      setSection(SECTIONS[next].id);
                      document.getElementById(`user-tab-${SECTIONS[next].id}`)?.focus();
                    }
                  }}
                  className={`min-h-8 rounded-lg px-2.5 text-xs font-semibold transition-colors ${
                    section === item.id
                      ? 'bg-ink-900 text-cream-100 dark:bg-gold-400 dark:text-ink-900'
                      : 'text-muted-strong hover:bg-cream-150 dark:hover:bg-ink-800'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1" role="group" aria-label="Período">
              {PERIODS.map((period) => (
                <button
                  key={period}
                  type="button"
                  onClick={() => setDays(period)}
                  aria-pressed={days === period}
                  className={`min-h-8 rounded-lg px-2.5 text-2xs font-semibold ${
                    days === period
                      ? 'bg-cream-150 text-ink-900 dark:bg-ink-800 dark:text-cream-100'
                      : 'text-muted-strong hover:bg-cream-150 dark:hover:bg-ink-800'
                  }`}
                >
                  {period} d
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Corpo */}
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          {status === 'error' ? (
            <ErrorState
              title="Não foi possível abrir a ficha"
              description={error}
              onRetry={() => void load()}
            />
          ) : status === 'loading' && !insights ? (
            <div className="space-y-4" aria-busy="true">
              <span className="sr-only">A carregar a ficha…</span>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {Array.from({ length: 4 }).map((_, index) => (
                  <div key={index} className="ledger-panel p-4">
                    <Skeleton className="h-3 w-20" />
                    <Skeleton className="mt-3 h-6 w-12" />
                  </div>
                ))}
              </div>
              <div className="ledger-panel p-5">
                <Skeleton className="h-[220px] w-full" />
              </div>
            </div>
          ) : insights ? (
            <>
              {section === 'resumo' && (
                <div
                  role="tabpanel"
                  id="user-panel-resumo"
                  aria-labelledby="user-tab-resumo"
                  className="space-y-5"
                >
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <Stat label="Sessões" value={String(totals?.sessions ?? 0)} detail={`em ${days} dias`} />
                    <Stat
                      label="Dias com acesso"
                      value={String(totals?.activeDays ?? 0)}
                      detail="dias distintos"
                    />
                    <Stat
                      label="Páginas abertas"
                      value={String(totals?.pageViews ?? 0)}
                      detail="visitas registadas"
                    />
                    <Stat
                      label="Tempo de vídeo"
                      value={formatDuration(totals?.videoSeconds ?? 0)}
                      detail="reprodução real"
                    />
                  </div>

                  <div className="ledger-panel flex flex-wrap items-center justify-between gap-3 p-4">
                    <div className="text-xs text-muted-strong">
                      <p>
                        <span className="font-semibold text-ink-900 dark:text-cream-100">
                          Último acesso:
                        </span>{' '}
                        {formatRelative(totals?.lastSeen ?? null)} ·{' '}
                        {formatDateTime(totals?.lastSeen ?? null)}
                      </p>
                      <p className="mt-1">
                        <span className="font-semibold text-ink-900 dark:text-cream-100">
                          Primeiro registo:
                        </span>{' '}
                        {formatDateTime(totals?.firstSeen ?? profile?.createdAt ?? null)}
                      </p>
                    </div>
                    <p className="flex items-center gap-1.5 text-2xs text-muted-strong">
                      <MonitorSmartphone size={14} aria-hidden="true" />
                      {insights.events[0]?.device ?? 'Dispositivo não registado'}
                    </p>
                  </div>

                  <ChartFrame
                    headingLevel={3}
                    title="Acessos ao longo do tempo"
                    subtitle={`Sessões, páginas e aulas nos últimos ${days} dias`}
                    legend={[
                      { label: 'Sessões', color: '#A16207' },
                      { label: 'Páginas', color: '#2C3B5A' },
                      { label: 'Aulas', color: '#047857' },
                    ]}
                    loading={status === 'loading'}
                    empty={
                      dailyData.some((point) => point.sessions + point.pageViews + point.lessons > 0)
                        ? undefined
                        : {
                            message: 'Sem acessos neste período',
                            hint: 'Escolha 90 dias ou aguarde o próximo acesso da pessoa.',
                          }
                    }
                    summary={`Sessões por dia: ${dailyData.map((point) => `${point.label}: ${point.sessions}`).join('; ')}`}
                    table={{
                      columns: ['Dia', 'Sessões', 'Páginas', 'Aulas'],
                      rows: dailyData.map((point) => [
                        point.label,
                        point.sessions,
                        point.pageViews,
                        point.lessons,
                      ]),
                    }}
                    height={210}
                  >
                    <TrendChart
                      data={dailyData}
                      xKey="label"
                      height={210}
                      series={[
                        { key: 'sessions', label: 'Sessões', colorIndex: 0 },
                        { key: 'pageViews', label: 'Páginas', colorIndex: 1 },
                        { key: 'lessons', label: 'Aulas', colorIndex: 2 },
                      ]}
                    />
                  </ChartFrame>

                  <ChartFrame
                    headingLevel={3}
                    title="Quando usa a aplicação"
                    subtitle="Dia da semana × hora do dia"
                    summary={`Acontecimentos por dia e hora: ${matrix
                      .filter((cell) => cell.count > 0)
                      .map((cell) => `${cell.weekday}/${cell.hour}h: ${cell.count}`)
                      .join('; ')}`}
                    empty={
                      matrix.some((cell) => cell.count > 0)
                        ? undefined
                        : { message: 'Sem acontecimentos para mapear' }
                    }
                    height={190}
                  >
                    <ActivityHeatmap cells={matrix} />
                  </ChartFrame>

                  {(insights.lessons.length > 0 || enrolments.length > 0) && (
                    <ChartFrame
                      headingLevel={3}
                      title="Aulas e matrículas"
                      subtitle={`${insights.lessons.length} aula(s) nos cursos em que a pessoa está inscrita`}
                      empty={
                        lessonsDonut.length
                          ? undefined
                          : { message: 'Ainda não abriu nenhuma aula' }
                      }
                      summary={lessonsDonut
                        .map((slice) => `${slice.label}: ${slice.value}`)
                        .join('; ')}
                      table={{
                        columns: ['Aulas', 'Quantidade'],
                        rows: lessonsDonut.map((slice) => [slice.label, slice.value]),
                      }}
                      height={190}
                    >
                      <div className="flex h-full items-center gap-4">
                        <DonutChart
                          data={lessonsDonut}
                          height={170}
                          centerValue={String(insights.lessons.length)}
                          centerLabel="aulas"
                        />
                        <ul className="flex-1 space-y-1.5">
                          {lessonsDonut.map((slice) => (
                            <li
                              key={slice.label}
                              className="flex items-center justify-between text-xs text-muted-strong"
                            >
                              <span>{slice.label}</span>
                              <span className="font-mono font-bold text-ink-900 dark:text-cream-100">
                                {slice.value}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </ChartFrame>
                  )}
                </div>
              )}

              {section === 'acessos' && (
                <div
                  role="tabpanel"
                  id="user-panel-acessos"
                  aria-labelledby="user-tab-acessos"
                  className="space-y-4"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    {[
                      { id: 'all' as const, label: 'Tudo' },
                      { id: 'SESSION_START' as const, label: 'Entradas' },
                      { id: 'PAGE_VIEW' as const, label: 'Páginas' },
                      { id: 'LESSON_OPEN' as const, label: 'Aulas' },
                    ].map((filter) => (
                      <button
                        key={filter.id}
                        type="button"
                        onClick={() => {
                          setEventFilter(filter.id);
                          setPage(0);
                        }}
                        aria-pressed={eventFilter === filter.id}
                        className={`min-h-8 rounded-lg border px-3 text-2xs font-semibold ${
                          eventFilter === filter.id
                            ? 'border-accent text-accent dark:border-gold-400 dark:text-gold-400'
                            : 'border-cream-250 text-muted-strong hover:bg-cream-150 dark:border-ink-750 dark:hover:bg-ink-800'
                        }`}
                      >
                        {filter.label}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        const blob = new Blob([eventsToCsv(filteredEvents)], {
                          type: 'text/csv;charset=utf-8',
                        });
                        const url = URL.createObjectURL(blob);
                        const link = document.createElement('a');
                        link.href = url;
                        link.download = `acessos-${(profile?.name ?? 'utilizador')
                          .toLowerCase()
                          .replace(/[^a-z0-9]+/g, '-')}-${days}d.csv`;
                        link.click();
                        URL.revokeObjectURL(url);
                        toast.success('Registo exportado em CSV.');
                      }}
                      disabled={filteredEvents.length === 0}
                      className="ledger-secondary inline-flex items-center gap-1 text-2xs disabled:opacity-50"
                    >
                      <Download size={13} aria-hidden="true" />
                      Exportar CSV
                    </button>
                    <span className="ml-auto text-2xs text-muted-strong">
                      {filteredEvents.length} registo(s) — mais recentes primeiro
                    </span>
                  </div>

                  {filteredEvents.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-cream-250 px-4 py-8 text-center dark:border-ink-750">
                      <p className="text-sm font-semibold text-ink-900 dark:text-cream-100">
                        Sem registos deste tipo
                      </p>
                      <p className="mx-auto mt-1 max-w-sm text-xs text-muted-strong">
                        O registo guarda a entrada, a página e a aula — não guarda o que a pessoa
                        escreve.
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[560px] text-left text-xs">
                          <caption className="sr-only">Acontecimentos registados</caption>
                          <thead>
                            <tr className="text-2xs text-muted-strong">
                              <th scope="col" className="py-2 pr-3 font-semibold">Quando</th>
                              <th scope="col" className="py-2 pr-3 font-semibold">O que</th>
                              <th scope="col" className="py-2 pr-3 font-semibold">Onde</th>
                              <th scope="col" className="py-2 font-semibold">Detalhe</th>
                            </tr>
                          </thead>
                          <tbody>
                            {pageEvents.map((event) => (
                              <tr
                                key={event.id}
                                className="border-t border-cream-250 align-top dark:border-ink-750"
                              >
                                <td className="py-2 pr-3 whitespace-nowrap text-muted-strong">
                                  {formatDateTime(event.at)}
                                </td>
                                <td className="py-2 pr-3 text-ink-900 dark:text-cream-100">
                                  {describeEvent(event.type)}
                                </td>
                                <td className="py-2 pr-3 text-muted-strong">
                                  {event.path ? describePath(event.path) : '—'}
                                </td>
                                <td className="py-2 text-muted-strong">
                                  <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                    {event.durationSeconds !== null && (
                                      <span className="font-mono">
                                        {formatDuration(event.durationSeconds)}
                                      </span>
                                    )}
                                    {event.device && <span>{event.device}</span>}
                                    {!event.durationSeconds && !event.device && '—'}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      <div className="flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() => setPage((value) => Math.max(0, value - 1))}
                          disabled={currentPage === 0}
                          className="ledger-secondary inline-flex items-center gap-1 text-2xs disabled:opacity-50"
                        >
                          <ChevronLeft size={14} aria-hidden="true" />
                          Anterior
                        </button>
                        <span className="text-2xs text-muted-strong">
                          Página {currentPage + 1} de {pageCount}
                        </span>
                        <button
                          type="button"
                          onClick={() => setPage((value) => Math.min(pageCount - 1, value + 1))}
                          disabled={currentPage >= pageCount - 1}
                          className="ledger-secondary inline-flex items-center gap-1 text-2xs disabled:opacity-50"
                        >
                          Seguinte
                          <ChevronRight size={14} aria-hidden="true" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}

              {section === 'aulas' && (
                <div
                  role="tabpanel"
                  id="user-panel-aulas"
                  aria-labelledby="user-tab-aulas"
                  className="space-y-4"
                >
                  {insights.lessons.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-cream-250 px-4 py-8 text-center dark:border-ink-750">
                      <GraduationCap size={24} aria-hidden="true" className="mx-auto text-muted-strong" />
                      <p className="mt-2 text-sm font-semibold text-ink-900 dark:text-cream-100">
                        {enrolments.length === 0
                          ? 'Sem matrícula activa — por isso, sem aulas'
                          : 'Os cursos desta pessoa ainda não têm aulas'}
                      </p>
                      <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-muted-strong">
                        «Tem aulas?» responde-se pela matrícula e pelo programa: sem curso com
                        aulas publicadas, não há nada para assistir. Pode matricular na secção
                        Gestão.
                      </p>
                      <button
                        type="button"
                        onClick={() => setSection('gestao')}
                        className="ledger-secondary mt-3 inline-flex items-center gap-1.5 text-xs"
                      >
                        <BookOpen size={14} aria-hidden="true" />
                        Gerir matrículas
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="grid gap-3 sm:grid-cols-2">
                        {enrolments.map((course) => (
                          <div key={course.courseId} className="ledger-panel p-4">
                            <p className="truncate text-sm font-semibold text-ink-900 dark:text-cream-100">
                              {course.title}
                            </p>
                            <p className="mt-1 text-2xs text-muted-strong">
                              {course.lessonsCompleted} de {course.lessonsTotal} aulas concluídas ·{' '}
                              {formatDuration(course.videoSeconds)} de vídeo
                            </p>
                            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-cream-150 dark:bg-ink-800">
                              <div
                                className="h-full rounded-full bg-accent"
                                style={{
                                  width: `${
                                    course.lessonsTotal
                                      ? Math.min(
                                          100,
                                          Math.round((course.lessonsCompleted / course.lessonsTotal) * 100),
                                        )
                                      : 0
                                  }%`,
                                }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[620px] text-left text-xs">
                          <caption className="sr-only">Aulas e estado de cada uma</caption>
                          <thead>
                            <tr className="text-2xs text-muted-strong">
                              <th scope="col" className="py-2 pr-3 font-semibold">Aula</th>
                              <th scope="col" className="py-2 pr-3 font-semibold">Curso</th>
                              <th scope="col" className="py-2 pr-3 font-semibold">Estado</th>
                              <th scope="col" className="py-2 pr-3 font-semibold">Viu</th>
                              <th scope="col" className="py-2 font-semibold">Última abertura</th>
                            </tr>
                          </thead>
                          <tbody>
                            {insights.lessons.map((lesson) => (
                              <tr
                                key={lesson.lessonId}
                                className="border-t border-cream-250 dark:border-ink-750"
                              >
                                <th scope="row" className="py-2 pr-3 font-semibold text-ink-900 dark:text-cream-100">
                                  {lesson.title}
                                </th>
                                <td className="py-2 pr-3 text-muted-strong">{lesson.courseTitle}</td>
                                <td className="py-2 pr-3">
                                  <span
                                    className={`inline-flex rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                                      lesson.completed
                                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                                        : lesson.opened
                                          ? 'bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300'
                                          : 'bg-cream-150 text-muted-strong dark:bg-ink-800'
                                    }`}
                                  >
                                    {lesson.completed
                                      ? 'Concluída'
                                      : lesson.opened
                                        ? 'Em curso'
                                        : 'Por abrir'}
                                  </span>
                                </td>
                                <td className="py-2 pr-3 text-muted-strong">
                                  {formatDuration(lesson.watchedSeconds)}
                                </td>
                                <td className="py-2 text-muted-strong">
                                  {lesson.openedAt ? formatDateTime(lesson.openedAt) : 'Nunca'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </>
                  )}
                </div>
              )}

              {section === 'academico' && (
                <div
                  role="tabpanel"
                  id="user-panel-academico"
                  aria-labelledby="user-tab-academico"
                  className="space-y-5"
                >
                  <section className="ledger-panel p-4" aria-label="Matrículas">
                    <h3 className="font-serif text-sm font-semibold text-ink-900 dark:text-cream-100">
                      Cursos em que está inscrito
                    </h3>
                    {enrolments.length === 0 ? (
                      <p className="mt-2 text-xs text-muted-strong">
                        Nenhuma matrícula registada. Sem matrícula, a pessoa não vê aulas.
                      </p>
                    ) : (
                      <ul className="mt-3 space-y-2">
                        {enrolments.map((course) => (
                          <li
                            key={course.courseId}
                            className="flex flex-wrap items-center justify-between gap-2 border-t border-cream-250 pt-2 text-xs first:border-0 first:pt-0 dark:border-ink-750"
                          >
                            <span className="text-ink-900 dark:text-cream-100">{course.title}</span>
                            <span className="flex items-center gap-3 text-muted-strong">
                              <span>
                                {course.progressPercent === null
                                  ? 'Progresso não lançado'
                                  : `${course.progressPercent}% de progresso`}
                              </span>
                              <span>
                                {course.lessonsCompleted}/{course.lessonsTotal} aulas
                              </span>
                              <span className="flex items-center gap-1">
                                <CalendarClock size={12} aria-hidden="true" />
                                {course.enrolledAt ? formatDateTime(course.enrolledAt) : 'sem data'}
                              </span>
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>

                  <section className="ledger-panel p-4" aria-label="Presenças">
                    <h3 className="font-serif text-sm font-semibold text-ink-900 dark:text-cream-100">
                      Presenças
                    </h3>
                    {insights.attendance.total === 0 ? (
                      <p className="mt-2 text-xs text-muted-strong">
                        Ainda não há registos de presença para esta pessoa.
                      </p>
                    ) : (
                      <ul className="mt-3 flex flex-wrap gap-2">
                        {Object.entries(insights.attendance.byStatus).map(([key, value]) => (
                          <li
                            key={key}
                            className="rounded-lg bg-cream-150 px-2 py-1 text-2xs dark:bg-ink-800"
                          >
                            <span className="font-mono font-bold text-ink-900 dark:text-cream-100">
                              {value}
                            </span>{' '}
                            <span className="text-muted-strong">{key.toLowerCase()}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>

                  <section className="ledger-panel p-4" aria-label="Avaliações">
                    <h3 className="font-serif text-sm font-semibold text-ink-900 dark:text-cream-100">
                      Avaliações
                    </h3>
                    {insights.grades.length === 0 ? (
                      <p className="mt-2 text-xs text-muted-strong">
                        Sem notas lançadas. A média só aparece quando existe pelo menos uma
                        avaliação publicada.
                      </p>
                    ) : (
                      <>
                        <p className="mt-2 text-xs text-muted-strong">
                          Média:{' '}
                          <span className="font-mono font-bold text-ink-900 dark:text-cream-100">
                            {averageGrade(insights.grades)}
                          </span>
                        </p>
                        <ul className="mt-3 space-y-1.5">
                          {insights.grades.map((grade, index) => (
                            <li
                              key={`${grade.title ?? 'avaliação'}-${index}`}
                              className="flex items-center justify-between gap-3 border-t border-cream-250 pt-1.5 text-xs first:border-0 first:pt-0 dark:border-ink-750"
                            >
                              <span className="min-w-0 flex-1 truncate text-ink-900 dark:text-cream-100">
                                {grade.title ?? 'Avaliação sem título'}
                              </span>
                              <span className="font-mono text-muted-strong">
                                {grade.score ?? '—'}
                                {grade.pointsPossible ? ` / ${grade.pointsPossible}` : ''}
                              </span>
                              <span className="text-2xs text-muted-strong">
                                {grade.status?.toLowerCase() ?? 'sem estado'}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </>
                    )}
                  </section>
                </div>
              )}

              {section === 'gestao' && (
                <div
                  role="tabpanel"
                  id="user-panel-gestao"
                  aria-labelledby="user-tab-gestao"
                  className="space-y-5"
                >
                  <section className="ledger-panel p-4" aria-label="Dados de contacto">
                    <h3 className="font-serif text-sm font-semibold text-ink-900 dark:text-cream-100">
                      Contacto
                    </h3>
                    <dl className="mt-3 space-y-2 text-xs">
                      <div className="flex items-center gap-2">
                        <Mail size={14} aria-hidden="true" className="text-accent dark:text-gold-400" />
                        <dt className="sr-only">E-mail</dt>
                        <dd className="text-ink-900 dark:text-cream-100">{profile?.email}</dd>
                      </div>
                      <div className="flex items-center gap-2">
                        <Phone size={14} aria-hidden="true" className="text-accent dark:text-gold-400" />
                        <dt className="sr-only">Telefone</dt>
                        <dd className="text-muted-strong">{profile?.phone || 'Não indicado'}</dd>
                      </div>
                      <div className="flex items-start gap-2">
                        <ShieldCheck size={14} aria-hidden="true" className="mt-0.5 text-accent dark:text-gold-400" />
                        <div>
                          <dt className="sr-only">Palavra-passe</dt>
                          <dd className="text-muted-strong">
                            A administração não vê nem repõe palavras-passe. Pode pedir que a pessoa
                            defina uma nova no próximo acesso, e é ela quem a escreve.
                          </dd>
                        </div>
                      </div>
                    </dl>
                  </section>

                  <section className="ledger-panel p-4" aria-label="Papel e acesso">
                    <h3 className="font-serif text-sm font-semibold text-ink-900 dark:text-cream-100">
                      Papel e acesso
                    </h3>
                    <div className="mt-3 flex flex-wrap items-end gap-3">
                      <label className="text-2xs font-semibold text-muted-strong">
                        Papel
                        <select
                          value={roleDraft}
                          onChange={(event) => setRoleDraft(event.target.value)}
                          className="ledger-input mt-1 block min-w-40"
                        >
                          <option value="ALUNO">Aluno</option>
                          <option value="PROFESSOR">Professor</option>
                          <option value="ADMIN">Administrador</option>
                        </select>
                      </label>
                      <button
                        type="button"
                        onClick={() => void changeRole()}
                        disabled={busy === 'role' || roleDraft === profile?.role}
                        className="ledger-secondary inline-flex items-center gap-1.5 text-xs disabled:opacity-50"
                      >
                        {busy === 'role' ? (
                          <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                        ) : (
                          <UserCheck size={14} aria-hidden="true" />
                        )}
                        Guardar papel
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setConfirm(profile?.status === 'ACTIVE' ? 'suspend' : 'activate')
                        }
                        className="ledger-secondary inline-flex items-center gap-1.5 text-xs"
                      >
                        <ShieldAlert size={14} aria-hidden="true" />
                        {profile?.status === 'ACTIVE' ? 'Suspender acesso' : 'Reactivar acesso'}
                      </button>

                      <button
                        type="button"
                        onClick={() => setConfirm('require-password')}
                        className="ledger-secondary inline-flex items-center gap-1.5 text-xs"
                      >
                        <KeyRound size={14} aria-hidden="true" />
                        Pedir nova palavra-passe
                      </button>
                    </div>
                  </section>

                  <section className="ledger-panel p-4" aria-label="Matrículas">
                    <h3 className="font-serif text-sm font-semibold text-ink-900 dark:text-cream-100">
                      Matrículas
                    </h3>
                    {enrolments.length > 0 && (
                      <ul className="mt-3 space-y-1.5">
                        {enrolments.map((course) => (
                          <li
                            key={course.courseId}
                            className="flex items-center justify-between gap-2 text-xs"
                          >
                            <span className="truncate text-ink-900 dark:text-cream-100">
                              {course.title}
                            </span>
                            <button
                              type="button"
                              onClick={() => void unenrol(course.courseId)}
                              disabled={busy === `unenrol-${course.courseId}`}
                              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-2xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50 dark:text-rose-300 dark:hover:bg-rose-950/40"
                            >
                              {busy === `unenrol-${course.courseId}` ? (
                                <Loader2 size={12} className="animate-spin" aria-hidden="true" />
                              ) : (
                                <X size={12} aria-hidden="true" />
                              )}
                              Remover
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}

                    {availableCourses.length > 0 ? (
                      <div className="mt-3 flex flex-wrap items-end gap-2">
                        <label className="min-w-52 flex-1 text-2xs font-semibold text-muted-strong">
                          Matricular em
                          <select
                            value={courseDraft}
                            onChange={(event) => setCourseDraft(event.target.value)}
                            className="ledger-input mt-1 block"
                          >
                            <option value="">Escolha um curso…</option>
                            {availableCourses.map((course) => (
                              <option key={course.id} value={course.id}>
                                {course.title}
                                {course.status === 'DRAFT' ? ' (rascunho)' : ''}
                              </option>
                            ))}
                          </select>
                        </label>
                        <button
                          type="button"
                          onClick={() => void enrol()}
                          disabled={!courseDraft || busy === 'enrol'}
                          className="ledger-primary inline-flex items-center gap-1.5 text-xs disabled:opacity-50"
                        >
                          {busy === 'enrol' ? (
                            <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                          ) : (
                            <BookOpen size={14} aria-hidden="true" />
                          )}
                          Matricular
                        </button>
                      </div>
                    ) : (
                      <p className="mt-3 text-xs text-muted-strong">
                        {courses.length === 0
                          ? 'Ainda não há cursos criados para matricular.'
                          : 'Já está matriculado em todos os cursos existentes.'}
                      </p>
                    )}
                  </section>

                  <section className="ledger-panel p-4" aria-label="Enviar aviso">
                    <h3 className="font-serif text-sm font-semibold text-ink-900 dark:text-cream-100">
                      Enviar aviso
                    </h3>
                    <p className="mt-1 text-2xs text-muted-strong">
                      Aparece no sino de notificações da pessoa. Um aviso, não uma mensagem — não
                      espera resposta.
                    </p>
                    <label className="mt-3 block text-2xs font-semibold text-muted-strong">
                      Texto do aviso
                      <textarea
                        value={noticeText}
                        onChange={(event) => setNoticeText(event.target.value)}
                        maxLength={280}
                        className="ledger-input mt-1 min-h-16 w-full resize-y"
                        placeholder="Ex.: a aula de quinta passa para as 19h."
                      />
                    </label>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span aria-live="polite" className="text-2xs text-muted-strong">
                        {noticeText.length}/280
                      </span>
                      <button
                        type="button"
                        onClick={() => void sendNotice()}
                        disabled={!noticeText.trim() || busy === 'notice'}
                        className="ledger-primary inline-flex items-center gap-1.5 text-xs disabled:opacity-50"
                      >
                        {busy === 'notice' ? (
                          <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                        ) : (
                          <Send size={14} aria-hidden="true" />
                        )}
                        Enviar
                      </button>
                    </div>
                  </section>

                  <section
                    className="rounded-xl border border-rose-200 p-4 dark:border-rose-900/60"
                    aria-label="Apagar conta"
                  >
                    <h3 className="text-xs font-semibold text-rose-700 dark:text-rose-300">
                      Apagar conta
                    </h3>
                    <p className="mt-1 text-2xs leading-relaxed text-muted-strong">
                      Remove a conta e o acesso em definitivo. O histórico académico fica sem
                      titular e o registo de actividade é apagado com a conta. Não se desfaz.
                    </p>
                    <button
                      type="button"
                      onClick={() => setConfirm('delete')}
                      className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-rose-300 px-3 py-2 text-2xs font-mono font-bold uppercase text-rose-700 hover:bg-rose-50 dark:border-rose-900/60 dark:text-rose-300 dark:hover:bg-rose-950/40"
                    >
                      <Trash2 size={13} aria-hidden="true" />
                      Apagar conta…
                    </button>
                  </section>
                </div>
              )}
            </>
          ) : null}
        </div>
      </div>

      <ConfirmDialog
        open={confirm === 'suspend'}
        title="Suspender esta conta?"
        description="O acesso termina imediatamente. Notas, mensagens e histórico ficam guardados e voltam se a conta for reactivada."
        confirmLabel="Suspender"
        danger
        busy={busy === 'status'}
        onCancel={() => setConfirm(null)}
        onConfirm={() => void setAccountStatus('SUSPENDED')}
      />
      <ConfirmDialog
        open={confirm === 'activate'}
        title="Reactivar esta conta?"
        description="A pessoa volta a poder entrar com a mesma palavra-passe."
        confirmLabel="Reactivar"
        busy={busy === 'status'}
        onCancel={() => setConfirm(null)}
        onConfirm={() => void setAccountStatus('ACTIVE')}
      />
      <ConfirmDialog
        open={confirm === 'require-password'}
        title="Pedir uma nova palavra-passe?"
        description="No próximo acesso, a pessoa é encaminhada para definir uma palavra-passe nova. A administração não a vê nem a escolhe."
        confirmLabel="Pedir troca"
        busy={busy === 'password'}
        onCancel={() => setConfirm(null)}
        onConfirm={() => void requirePasswordChange()}
      />
      <ConfirmDialog
        open={confirm === 'delete'}
        title="Apagar a conta em definitivo?"
        description={`A conta ${profile?.email ?? ''} é removida, o acesso termina e o registo de actividade desaparece com ela.`}
        confirmLabel="Apagar conta"
        danger
        busy={busy === 'delete'}
        requireText={profile?.email}
        onCancel={() => setConfirm(null)}
        onConfirm={() => void deleteAccount()}
      />
    </div>
  );
}

function Stat({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <div className="ledger-panel p-4">
      <p className="text-2xs font-semibold text-muted-strong">{label}</p>
      <p className="mt-1 font-serif text-xl font-semibold text-ink-900 dark:text-white">{value}</p>
      <p className="mt-0.5 text-2xs text-muted-strong">{detail}</p>
    </div>
  );
}

/** Média só com notas numéricas e avaliações com pontuação definida. */
function averageGrade(grades: UserInsights['grades']): string {
  const values = grades
    .filter((grade) => grade.score !== null && grade.pointsPossible)
    .map((grade) => (Number(grade.score) / Number(grade.pointsPossible)) * 20);
  if (!values.length) return 'sem notas numéricas';
  const average = values.reduce((sum, value) => sum + value, 0) / values.length;
  return `${average.toFixed(1)} / 20`;
}
