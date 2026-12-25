/**
 * Leitura das funções de análise, sem confiar no formato.
 *
 * O PostgREST devolve `jsonb` como objecto JavaScript solto: números podem
 * chegar como `number`, como `string` (bigint serializado) ou não chegar. Se o
 * ecrã somar `undefined` recebe `NaN` — e um gráfico com `NaN` desenha uma linha
 * que atravessa o cartão. Aqui cada campo passa por `num()`/`text()`, e o que
 * falta é `null`, não zero inventado.
 */

export interface DailyPoint {
  day: string;
  sessions: number;
  pageViews: number;
  lessons: number;
}

export interface HourPoint {
  hour: number;
  count: number;
}

export interface WeekdayPoint {
  weekday: number;
  count: number;
}

export interface PathStat {
  path: string;
  views: number;
}

export interface CourseInsight {
  courseId: string;
  title: string;
  status: string | null;
  enrolledAt: string | null;
  progressPercent: number | null;
  lessonsTotal: number;
  lessonsCompleted: number;
  lessonsOpened: number;
  videoSeconds: number;
  lastActivity: string | null;
}

export interface LessonInsight {
  lessonId: string;
  title: string;
  courseId: string;
  courseTitle: string;
  position: number | null;
  duration: string | null;
  scheduledAt: string | null;
  opened: boolean;
  openedAt: string | null;
  completed: boolean;
  videoProgressSeconds: number;
  watchedSeconds: number;
}

export interface GradeInsight {
  title: string | null;
  score: number | null;
  pointsPossible: number | null;
  status: string | null;
  gradedAt: string | null;
}

export interface ActivityEventRow {
  id: string;
  type: string;
  path: string | null;
  entityType: string | null;
  entityId: string | null;
  durationSeconds: number | null;
  device: string | null;
  at: string;
}

export interface UserInsights {
  profile: {
    id: string;
    name: string;
    email: string;
    role: string;
    status: string;
    statusText: string | null;
    phone: string | null;
    avatar: string | null;
    createdAt: string | null;
    mustChangePassword: boolean;
    bio: string | null;
    lastSignInAt: string | null;
    emailConfirmedAt: string | null;
  };
  totals: {
    sessions: number;
    pageViews: number;
    activeDays: number;
    lessonsOpened: number;
    lessonsCompleted: number;
    videoSeconds: number;
    messagesSent: number;
    firstSeen: string | null;
    lastSeen: string | null;
    courses: number;
    coursesActive: number;
  };
  daily: DailyPoint[];
  hours: HourPoint[];
  weekdays: WeekdayPoint[];
  paths: PathStat[];
  courses: CourseInsight[];
  lessons: LessonInsight[];
  attendance: { total: number; byStatus: Record<string, number> };
  grades: GradeInsight[];
  events: ActivityEventRow[];
}

export interface UserActivityRow {
  userId: string;
  sessions: number;
  pageViews: number;
  activeDays: number;
  lessonsOpened: number;
  lessonsCompleted: number;
  videoSeconds: number;
  lastSeen: string | null;
  lastPath: string | null;
  courses: number;
}

export interface Overview {
  totals: {
    events: number;
    sessions: number;
    activeUsers: number;
    pageViews: number;
    lessonsOpened: number;
    lessonsCompleted: number;
    videoSeconds: number;
    activeToday: number;
    active7d: number;
    registered: number;
    newUsers: number;
  };
  daily: { day: string; sessions: number; users: number }[];
  roles: { role: string; users: number; active: number; sessions: number }[];
  topUsers: {
    userId: string;
    name: string;
    role: string;
    sessions: number;
    pageViews: number;
    lessons: number;
    videoSeconds: number;
    lastSeen: string | null;
  }[];
  hours: HourPoint[];
  courses: {
    courseId: string;
    title: string;
    status: string | null;
    students: number;
    lessons: number;
    lessonsCompleted: number;
    averageProgress: number | null;
  }[];
}

const num = (value: unknown): number => {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return 0;
};

const maybeNum = (value: unknown): number | null => {
  if (value === null || value === undefined || value === '') return null;
  const parsed = num(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const text = (value: unknown): string | null =>
  typeof value === 'string' && value.length > 0 ? value : null;

const bool = (value: unknown): boolean => value === true || value === 'true';

const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

const record = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' ? (value as Record<string, unknown>) : {};

function mapDaily(value: unknown): DailyPoint[] {
  return list(value).map((raw) => {
    const item = record(raw);
    return {
      day: text(item.day) ?? '',
      sessions: num(item.sessions),
      pageViews: num(item.page_views),
      lessons: num(item.lessons),
    };
  });
}

export function normalizeOverview(raw: unknown): Overview {
  const data = record(raw);
  const totals = record(data.totals);
  return {
    totals: {
      events: num(totals.events),
      sessions: num(totals.sessions),
      activeUsers: num(totals.active_users),
      pageViews: num(totals.page_views),
      lessonsOpened: num(totals.lessons_opened),
      lessonsCompleted: num(totals.lessons_completed),
      videoSeconds: num(totals.video_seconds),
      activeToday: num(totals.active_today),
      active7d: num(totals.active_7d),
      registered: num(totals.registered),
      newUsers: num(totals.new_users),
    },
    daily: list(data.daily).map((entry) => {
      const item = record(entry);
      return {
        day: text(item.day) ?? '',
        sessions: num(item.sessions),
        users: num(item.users),
      };
    }),
    roles: list(data.roles).map((entry) => {
      const item = record(entry);
      return {
        role: text(item.role) ?? 'ALUNO',
        users: num(item.users),
        active: num(item.active),
        sessions: num(item.sessions),
      };
    }),
    topUsers: list(data.top_users).map((entry) => {
      const item = record(entry);
      return {
        userId: text(item.user_id) ?? '',
        name: text(item.name) ?? 'Conta sem nome',
        role: text(item.role) ?? 'ALUNO',
        sessions: num(item.sessions),
        pageViews: num(item.page_views),
        lessons: num(item.lessons),
        videoSeconds: num(item.video_seconds),
        lastSeen: text(item.last_seen),
      };
    }),
    hours: list(data.hours).map((entry) => {
      const item = record(entry);
      return { hour: num(item.hour), count: num(item.count) };
    }),
    courses: list(data.courses).map((entry) => {
      const item = record(entry);
      return {
        courseId: text(item.course_id) ?? '',
        title: text(item.title) ?? 'Curso sem título',
        status: text(item.status),
        students: num(item.students),
        lessons: num(item.lessons),
        lessonsCompleted: num(item.lessons_completed),
        averageProgress: maybeNum(item.average_progress),
      };
    }),
  };
}

export function normalizeUsersActivity(raw: unknown): UserActivityRow[] {
  return list(raw).map((entry) => {
    const item = record(entry);
    return {
      userId: text(item.user_id) ?? '',
      sessions: num(item.sessions),
      pageViews: num(item.page_views),
      activeDays: num(item.active_days),
      lessonsOpened: num(item.lessons_opened),
      lessonsCompleted: num(item.lessons_completed),
      videoSeconds: num(item.video_seconds),
      lastSeen: text(item.last_seen),
      lastPath: text(item.last_path),
      courses: num(item.courses),
    };
  });
}

export function normalizeUserInsights(raw: unknown): UserInsights {
  const data = record(raw);
  const profile = record(data.profile);
  const totals = record(data.totals);
  const attendance = record(data.attendance);
  const byStatusRaw = record(attendance.by_status);
  const byStatus: Record<string, number> = {};
  for (const [key, value] of Object.entries(byStatusRaw)) byStatus[key] = num(value);

  return {
    profile: {
      id: text(profile.id) ?? '',
      name: text(profile.name) ?? 'Conta sem nome',
      email: text(profile.email) ?? '',
      role: text(profile.role) ?? 'ALUNO',
      status: text(profile.status) ?? 'ACTIVE',
      statusText: text(profile.status_text),
      phone: text(profile.phone),
      avatar: text(profile.avatar),
      createdAt: text(profile.created_at),
      mustChangePassword: bool(profile.must_change_password),
      bio: text(profile.bio),
      lastSignInAt: text(profile.last_sign_in_at),
      emailConfirmedAt: text(profile.email_confirmed_at),
    },
    totals: {
      sessions: num(totals.sessions),
      pageViews: num(totals.page_views),
      activeDays: num(totals.active_days),
      lessonsOpened: num(totals.lessons_opened),
      lessonsCompleted: num(totals.lessons_completed),
      videoSeconds: num(totals.video_seconds),
      messagesSent: num(totals.messages_sent),
      firstSeen: text(totals.first_seen),
      lastSeen: text(totals.last_seen),
      courses: num(totals.courses),
      coursesActive: num(totals.courses_active),
    },
    daily: mapDaily(data.daily),
    hours: list(data.hours).map((entry) => {
      const item = record(entry);
      return { hour: num(item.hour), count: num(item.count) };
    }),
    weekdays: list(data.weekdays).map((entry) => {
      const item = record(entry);
      return { weekday: num(item.weekday), count: num(item.count) };
    }),
    paths: list(data.paths).map((entry) => {
      const item = record(entry);
      return { path: text(item.path) ?? '/', views: num(item.views) };
    }),
    courses: list(data.courses).map((entry) => {
      const item = record(entry);
      return {
        courseId: text(item.course_id) ?? '',
        title: text(item.title) ?? 'Curso sem título',
        status: text(item.status),
        enrolledAt: text(item.enrolled_at),
        progressPercent: maybeNum(item.progress_percent),
        lessonsTotal: num(item.lessons_total),
        lessonsCompleted: num(item.lessons_completed),
        lessonsOpened: num(item.lessons_opened),
        videoSeconds: num(item.video_seconds),
        lastActivity: text(item.last_activity),
      };
    }),
    lessons: list(data.lessons).map((entry) => {
      const item = record(entry);
      return {
        lessonId: text(item.lesson_id) ?? '',
        title: text(item.title) ?? 'Aula sem título',
        courseId: text(item.course_id) ?? '',
        courseTitle: text(item.course_title) ?? 'Curso sem título',
        position: maybeNum(item.position),
        duration: text(item.duration),
        scheduledAt: text(item.scheduled_at),
        opened: bool(item.opened),
        openedAt: text(item.opened_at),
        completed: bool(item.completed),
        videoProgressSeconds: num(item.video_progress_seconds),
        watchedSeconds: num(item.watched_seconds),
      };
    }),
    attendance: { total: num(attendance.total), byStatus },
    grades: list(data.grades).map((entry) => {
      const item = record(entry);
      return {
        title: text(item.title),
        score: maybeNum(item.score),
        pointsPossible: maybeNum(item.points_possible),
        status: text(item.status),
        gradedAt: text(item.graded_at),
      };
    }),
    events: list(data.events).map((entry) => {
      const item = record(entry);
      const metadata = record(item.metadata);
      return {
        id: text(item.id) ?? '',
        type: text(item.type) ?? 'PAGE_VIEW',
        path: text(item.path),
        entityType: text(item.entity_type),
        entityId: text(item.entity_id),
        durationSeconds: maybeNum(item.duration),
        device: text(metadata.device),
        at: text(item.at) ?? '',
      };
    }),
  };
}

/* ---------------------------------------------------------------- *
 * Formatação — uma só, para os gráficos e as tabelas concordarem.
 * ---------------------------------------------------------------- */

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '0 min';
  const totalMinutes = Math.round(seconds / 60);
  if (totalMinutes < 1) return 'menos de 1 min';
  if (totalMinutes < 60) return `${totalMinutes} min`;
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return minutes ? `${hours} h ${minutes} min` : `${hours} h`;
}

const dateTimeFormatter = new Intl.DateTimeFormat('pt-PT', {
  day: '2-digit',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});

const dayFormatter = new Intl.DateTimeFormat('pt-PT', { day: '2-digit', month: 'short' });

export function formatDateTime(iso: string | null): string {
  if (!iso) return 'Nunca';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Data inválida';
  return dateTimeFormatter.format(date);
}

export function formatDay(iso: string | null): string {
  if (!iso) return '—';
  const date = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(date.getTime())) return '—';
  return dayFormatter.format(date);
}

/** «há 3 minutos», «há 2 dias». Para a coluna «Último acesso». */
export function formatRelative(iso: string | null, now: number = Date.now()): string {
  if (!iso) return 'Nunca';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  const diffSeconds = Math.round((now - date.getTime()) / 1000);
  if (diffSeconds < 0) return formatDateTime(iso);
  if (diffSeconds < 60) return 'agora mesmo';
  const minutes = Math.round(diffSeconds / 60);
  if (minutes < 60) return `há ${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `há ${hours} h`;
  const days = Math.round(hours / 24);
  if (days === 1) return 'ontem';
  if (days < 30) return `há ${days} dias`;
  const months = Math.round(days / 30);
  if (months < 12) return `há ${months} ${months === 1 ? 'mês' : 'meses'}`;
  const years = Math.round(months / 12);
  return `há ${years} ${years === 1 ? 'ano' : 'anos'}`;
}

/** O caminho técnico («/aluno?tab=messages») em nome de ecrã («Aluno · mensagens»). */
const PATH_LABELS: Record<string, string> = {
  '/': 'Site · início',
  '/cursos': 'Programas',
  '/sobre': 'Sobre',
  '/professores': 'Formadores',
  '/blog': 'Blog',
  '/contacto': 'Contacto',
  '/entrar': 'Entrar',
  '/registo': 'Registo',
  '/conta': 'A minha conta',
  '/mensagens': 'Mensagens',
  '/aluno': 'Painel do aluno',
  '/professor': 'Painel do professor',
  '/admin': 'Painel de administração',
};

export function describePath(path: string | null): string {
  if (!path) return 'Página desconhecida';
  const [base, query] = path.split('?');
  const label = PATH_LABELS[base] ?? base;
  const tab = query?.match(/(?:^|&)tab=([^&]+)/)?.[1];
  if (!tab) return label;
  return `${label} · ${decodeURIComponent(tab)}`;
}

export const EVENT_LABELS: Record<string, string> = {
  SESSION_START: 'Entrou na aplicação',
  SESSION_END: 'Saiu da aplicação',
  PAGE_VIEW: 'Abriu uma página',
  LESSON_OPEN: 'Abriu uma aula',
  LESSON_COMPLETE: 'Concluiu uma aula',
  VIDEO_PROGRESS: 'Viu vídeo',
  MATERIAL_OPEN: 'Abriu material',
  ASSIGNMENT_OPEN: 'Abriu um trabalho',
  ASSESSMENT_OPEN: 'Abriu uma avaliação',
  MESSAGE_SENT: 'Enviou uma mensagem',
  DOWNLOAD: 'Descarregou um ficheiro',
};

export function describeEvent(type: string): string {
  return EVENT_LABELS[type] ?? type.toLowerCase().replace(/_/g, ' ');
}

/** Traduz o erro das funções de análise numa frase que diga o que fazer. */
export function describeAnalyticsError(error: unknown): string {
  const message =
    typeof error === 'string'
      ? error
      : error instanceof Error
        ? error.message
        : typeof error === 'object' && error !== null && 'message' in error
          ? String((error as { message: unknown }).message)
          : '';

  if (/42501|não é ADMIN|administra/i.test(message)) {
    return 'Esta conta não tem permissão de administração para ver a actividade. Saia e entre com uma conta de administrador.';
  }
  if (/fetch|network|Failed to fetch|timeout/i.test(message)) {
    return 'Sem ligação ao servidor. Verifique a internet e tente novamente.';
  }
  if (/does not exist|schema cache|PGRST202/i.test(message)) {
    return 'A base de dados ainda não tem as funções de análise desta versão. Aplique a migração 022 e recarregue.';
  }
  return message || 'Não foi possível ler a actividade.';
}

/* ---------------------------------------------------------------- *
 * Exportação
 * ---------------------------------------------------------------- */

/** Escapa um campo para CSV: aspas duplicadas e tudo entre aspas. */
function csvField(value: string | number): string {
  const text = String(value ?? '');
  return `"${text.replace(/"/g, '""')}"`;
}

export function toCsv(columns: string[], rows: (string | number)[][]): string {
  const header = columns.map(csvField).join(',');
  const body = rows.map((row) => row.map(csvField).join(',')).join('\n');
  return `${header}\n${body}`;
}

/**
 * O registo de acessos em CSV.
 *
 * Exportar é a diferença entre «o painel diz» e «o relatório prova»: uma
 * coordenação leva estes números para uma reunião. Não leva conteúdo de
 * mensagens — só o acontecimento, o caminho, o dispositivo e a duração.
 */
export function eventsToCsv(events: ActivityEventRow[]): string {
  return toCsv(
    ['Data e hora', 'Acontecimento', 'Página', 'Dispositivo', 'Duração (s)'],
    events.map((event) => [
      event.at,
      describeEvent(event.type),
      event.path ? describePath(event.path) : '',
      event.device ?? '',
      event.durationSeconds ?? '',
    ]),
  );
}
