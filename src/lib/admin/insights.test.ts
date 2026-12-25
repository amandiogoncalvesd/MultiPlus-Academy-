import { describe, expect, it } from 'vitest';
import {
  describeAnalyticsError,
  eventsToCsv,
  toCsv,
  describeEvent,
  describePath,
  formatDuration,
  formatRelative,
  normalizeOverview,
  normalizeUserInsights,
  normalizeUsersActivity,
} from './insights';

/**
 * O que se prova aqui não é o desenho dos gráficos: é que nenhum `undefined`,
 * `null` ou número em texto consegue chegar ao ecrã como `NaN`. Um painel de
 * gestão que mostra `NaN` destrói a confiança em todos os outros números.
 */

describe('normalizeOverview', () => {
  it('lê números que vêm como texto (bigint do PostgREST)', () => {
    const overview = normalizeOverview({
      totals: { sessions: '12', active_users: 5, page_views: null, registered: '14' },
      daily: [{ day: '2026-12-01', sessions: '3', users: 2 }],
      roles: [{ role: 'ALUNO', users: '9', active: 4, sessions: '7' }],
      top_users: [{ user_id: 'u1', name: null, role: 'ALUNO', sessions: '4' }],
      hours: [{ hour: 8, count: '2' }],
    });

    expect(overview.totals.sessions).toBe(12);
    expect(overview.totals.pageViews).toBe(0);
    expect(overview.totals.activeUsers).toBe(5);
    expect(overview.daily[0]).toEqual({ day: '2026-12-01', sessions: 3, users: 2 });
    expect(overview.roles[0].users).toBe(9);
    expect(overview.topUsers[0].name).toBe('Conta sem nome');
    expect(overview.hours[0]).toEqual({ hour: 8, count: 2 });
  });

  it('não rebenta com respostas vazias ou lixo', () => {
    const overview = normalizeOverview(null);
    expect(overview.totals.sessions).toBe(0);
    expect(overview.daily).toEqual([]);
    expect(overview.courses).toEqual([]);

    const weird = normalizeOverview({ totals: 'nada', daily: 'nada', roles: 42 });
    expect(weird.totals.events).toBe(0);
    expect(weird.daily).toEqual([]);
  });
});

describe('normalizeUsersActivity', () => {
  it('devolve uma linha por conta com os campos em camelCase', () => {
    const rows = normalizeUsersActivity([
      {
        user_id: 'u1',
        sessions: '3',
        page_views: 20,
        active_days: '2',
        lessons_opened: 4,
        lessons_completed: '1',
        video_seconds: '600',
        last_seen: '2026-12-05T10:00:00Z',
        last_path: '/aluno?tab=aulas',
        courses: 2,
      },
    ]);

    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      userId: 'u1',
      sessions: 3,
      pageViews: 20,
      activeDays: 2,
      lessonsOpened: 4,
      lessonsCompleted: 1,
      videoSeconds: 600,
      courses: 2,
      lastPath: '/aluno?tab=aulas',
    });
  });
});

describe('normalizeUserInsights', () => {
  it('preenche o que falta sem inventar valores', () => {
    const insights = normalizeUserInsights({
      profile: { id: 'u1', email: 'a@b.pt', role: 'ALUNO', status: 'ACTIVE' },
      totals: { sessions: 2 },
      attendance: { total: 3, by_status: { PRESENT: '2', ABSENT: 1 } },
      grades: [{ title: null, score: '14', points_possible: '20' }],
    });

    expect(insights.profile.name).toBe('Conta sem nome');
    expect(insights.profile.mustChangePassword).toBe(false);
    expect(insights.profile.lastSignInAt).toBeNull();
    expect(insights.totals.sessions).toBe(2);
    expect(insights.totals.videoSeconds).toBe(0);
    expect(insights.attendance.byStatus).toEqual({ PRESENT: 2, ABSENT: 1 });
    expect(insights.grades[0]).toMatchObject({ title: null, score: 14, pointsPossible: 20 });
    expect(insights.lessons).toEqual([]);
  });

  it('lê a matriz de aulas com booleanos e nulos', () => {
    const insights = normalizeUserInsights({
      lessons: [
        {
          lesson_id: 'l1',
          title: 'Aula 1',
          course_id: 'c1',
          course_title: 'Curso',
          opened: true,
          completed: 'true',
          watched_seconds: '90',
          video_progress_seconds: null,
        },
      ],
    });

    expect(insights.lessons[0]).toMatchObject({
      lessonId: 'l1',
      opened: true,
      completed: true,
      watchedSeconds: 90,
      videoProgressSeconds: 0,
    });
  });
});

describe('formatDuration', () => {
  it('fala em minutos e horas, nunca em segundos crus', () => {
    expect(formatDuration(0)).toBe('0 min');
    expect(formatDuration(20)).toBe('menos de 1 min');
    expect(formatDuration(95)).toBe('2 min');
    expect(formatDuration(3600)).toBe('1 h');
    expect(formatDuration(5400)).toBe('1 h 30 min');
  });
});

describe('formatRelative', () => {
  const now = new Date('2026-12-07T12:00:00Z').getTime();

  it('diz há quanto tempo, com palavras que uma pessoa usa', () => {
    expect(formatRelative(null, now)).toBe('Nunca');
    expect(formatRelative('2026-12-07T11:59:30Z', now)).toBe('agora mesmo');
    expect(formatRelative('2026-12-07T11:30:00Z', now)).toBe('há 30 min');
    expect(formatRelative('2026-12-07T08:00:00Z', now)).toBe('há 4 h');
    expect(formatRelative('2026-12-06T12:00:00Z', now)).toBe('ontem');
    expect(formatRelative('2026-12-02T12:00:00Z', now)).toBe('há 5 dias');
  });

  it('não trata uma data inválida como "agora"', () => {
    expect(formatRelative('não é uma data', now)).toBe('—');
  });
});

describe('describePath', () => {
  it('traduz o endereço técnico em nome de ecrã', () => {
    expect(describePath('/aluno')).toBe('Painel do aluno');
    expect(describePath('/aluno?tab=messages')).toBe('Painel do aluno · messages');
    expect(describePath('/qualquer-coisa')).toBe('/qualquer-coisa');
    expect(describePath(null)).toBe('Página desconhecida');
  });
});

describe('describeEvent', () => {
  it('usa frases, não constantes', () => {
    expect(describeEvent('SESSION_START')).toBe('Entrou na aplicação');
    expect(describeEvent('LESSON_OPEN')).toBe('Abriu uma aula');
    expect(describeEvent('QUALQUER_COISA')).toBe('qualquer coisa');
  });
});

describe('describeAnalyticsError', () => {
  it('traduz a recusa de permissão em instrução', () => {
    expect(describeAnalyticsError({ message: '42501: Só a administração pode...' })).toContain(
      'permissão de administração',
    );
  });

  it('distingue falta de rede de base por migrar', () => {
    expect(describeAnalyticsError(new Error('Failed to fetch'))).toContain('Sem ligação');
    expect(describeAnalyticsError({ message: 'function does not exist' })).toContain(
      'migração 022',
    );
  });
});

describe('exportação em CSV', () => {
  it('escapa aspas, vírgulas e quebras de linha', () => {
    const csv = toCsv(['Nome', 'Nota'], [['Silva, Ana', 'diz "ok"']]);
    expect(csv.split('\n')).toEqual(['"Nome","Nota"', '"Silva, Ana","diz ""ok"""']);
  });

  it('exporta os acessos sem conteúdo de mensagens', () => {
    const csv = eventsToCsv([
      {
        id: 'e1',
        type: 'PAGE_VIEW',
        path: '/aluno?tab=aulas',
        entityType: null,
        entityId: null,
        durationSeconds: null,
        device: 'Chrome · Android',
        at: '2026-12-07T10:00:00Z',
      },
    ]);

    expect(csv).toContain('"Abriu uma página"');
    expect(csv).toContain('"Painel do aluno · aulas"');
    expect(csv).toContain('"Chrome · Android"');
  });
});
