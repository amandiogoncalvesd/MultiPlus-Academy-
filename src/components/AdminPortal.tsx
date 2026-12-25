import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { resolveTab, syncTabParam } from '../lib/portalTab';
import { activityTracker } from '../lib/activity/tracker';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { PageId, User } from '../types';
import { useAuth } from './auth/AuthProvider';
import { supabase } from '../lib/supabase/client';
import { useTheme } from '../contexts/ThemeContext';
import { messageService } from '../services/supabase/messageService';
import { mapSupabaseUserToAppUser, type SupabaseUserRow } from '../lib/utils/userMapper';
import { Application, countPendingApplications } from '../services/supabase/applicationService';
import DashboardShell from './dashboard/DashboardShell';
import DashboardSidebar from './dashboard/DashboardSidebar';
import DashboardTopbar from './dashboard/DashboardTopbar';
import { ADMIN_TAB_IDS, ADMIN_TAB_TITLES, adminNav, type AdminTab } from './admin/tabs';
import AdminSettingsPage from './admin/AdminSettingsPage';
import AccountPanel from './account/AccountPanel';
import NotificationCenter from './admin/NotificationCenter';
import AdminUsersPage from './admin/AdminUsersPage';

// O observatório e a ficha trazem a biblioteca de gráficos. Só quem abre o
// separador — ou uma pessoa — paga esse download.
const UsersActivityPage = lazy(() => import('./admin/UsersActivityPage'));
const UserRecordDialog = lazy(() => import('./admin/UserRecordDialog'));
import AdminCoursesPage from './admin/AdminCoursesPage';
import AcademicStructurePage from './admin/AcademicStructurePage';
import AdminCertificatesPage from './admin/AdminCertificatesPage';
import AdminAuditLogPage from './admin/AdminAuditLogPage';
import MessagesWorkspace from './messaging/MessagesWorkspace';
import AnnouncementsBoard from './messaging/AnnouncementsBoard';
import AdminOverview from './admin/AdminOverview';
import AdminApplicationsPanel from './admin/AdminApplicationsPanel';
import { ErrorState, Skeleton } from './ui/States';
import type { AdminCertificate, AdminCourse, AdminEnrollment } from './admin/types';

interface AdminPortalProps {
  setCurrentPage: (page: PageId) => void;
  /** Abre o painel já n'«A minha conta» (link directo `/conta`). */
  initialTab?: AdminTab;
}

/** Aviso tal como a tabela `notifications` o guarda. */
interface AdminNotification {
  id: string;
  text: string;
  created_at: string;
  read: boolean;
}

/**
 * Uma resposta do PostgREST com erro não é uma resposta vazia.
 *
 * O cliente Supabase devolve `{ data, error }` em vez de lançar, por isso um
 * `await supabase...` sem verificação transforma «o RLS negou» em «não há
 * utilizadores». Aqui o erro sobe e o ecrã diz o que aconteceu.
 */
function must<T>(result: { data: T | null; error: { message: string } | null }): T | null {
  if (result.error) throw new Error(result.error.message);
  return result.data;
}

function describeFailure(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error ?? '');
  if (/fetch|network|Failed to fetch/i.test(message)) {
    return 'Sem ligação ao servidor. Verifique a internet e tente novamente.';
  }
  if (/permission|policy|row-level|JWT/i.test(message)) {
    return 'A sessão não tem permissão para ler estes dados. Saia e entre outra vez; se continuar, a política de acesso precisa de revisão.';
  }
  return message || 'Não foi possível ler os dados institucionais.';
}

export default function AdminPortal({ setCurrentPage, initialTab }: AdminPortalProps) {
  const { signOut, user: currentUser, updateUser: setCurrentUser } = useAuth();
  const { isDarkMode, toggleTheme, setThemeMode } = useTheme();
  // A transição é CSS que respeita o sistema; esta é JavaScript e não respeitava.
  const reduceMotion = useReducedMotion();

  const [activeTab, setActiveTab] = useState<AdminTab>(() =>
    resolveTab(ADMIN_TAB_IDS, initialTab, 'dashboard'),
  );

  // `/conta` pode chegar com o painel já montado; o separador acompanha.
  useEffect(() => {
    if (initialTab) setActiveTab(initialTab);
  }, [initialTab]);

  // O endereço acompanha o separador: recarregar devolve a pessoa ao mesmo ecrã.
  useEffect(() => {
    syncTabParam(activeTab, 'dashboard');
    // Mudar de separador é mudar de página: entra no registo da administração
    // (o mesmo efeito já corre quando o endereço muda).
    activityTracker.pageView(`${window.location.pathname}${window.location.search}`);
  }, [activeTab]);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [pendingApplications, setPendingApplications] = useState(0);
  const [applicantPrefill, setApplicantPrefill] = useState<{
    name: string;
    email: string;
    phone: string;
  } | null>(null);

  const [users, setUsers] = useState<User[]>([]);
  const [courses, setCourses] = useState<AdminCourse[]>([]);
  const [certificates, setCertificates] = useState<AdminCertificate[]>([]);
  const [enrollments, setEnrollments] = useState<AdminEnrollment[]>([]);
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [unreadMessages, setUnreadMessages] = useState(0);

  /** Ficha individual aberta a partir do observatório (id + nome de recurso). */
  const [record, setRecord] = useState<{ id: string; name: string } | null>(null);

  const [dataStatus, setDataStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [dataError, setDataError] = useState('');

  const userId = currentUser?.id;

  /**
   * Lê tudo o que os separadores mostram, de uma vez.
   *
   * Antes eram onze consultas em série repetidas a cada clique num separador;
   * agora é uma vaga em paralelo, ao entrar, e nova leitura só quando algo é
   * alterado (`onRefresh`). Nada aqui depende do separador activo.
   */
  const loadDatabase = useCallback(async () => {
    setDataStatus('loading');
    setDataError('');
    try {
      const [usersResult, profilesResult, certsResult, coursesResult, enrollmentsResult] =
        await Promise.all([
          supabase
            .from('users')
            .select(
              'id, email, nome_completo, role, status, status_text, must_change_password, telefone, foto_perfil, created_at',
            )
            .order('nome_completo', { ascending: true }),
          supabase.from('profiles').select('user_id, biografia'),
          supabase
            .from('certificates')
            .select(
              'id, codigo_validacao, emitido_em, final_grade, student_id, course_id, certificate_pdf_url',
            ),
          supabase
            .from('courses')
            .select(
              'id, title, description, duration, status, price, teacher_id, created_at, teacher:users!courses_teacher_id_fkey (id, nome_completo)',
            )
            .order('created_at', { ascending: false }),
          supabase.from('enrollments').select('id, course_id, status'),
        ]);

      const userRows = must(usersResult) ?? [];
      const profileRows = must(profilesResult) ?? [];
      const certificateRows = must(certsResult) ?? [];
      const courseRows = must(coursesResult) ?? [];
      const enrollmentRows = must(enrollmentsResult) ?? [];

      const bios = new Map(
        profileRows.map((profile: { user_id: string; biografia: string | null }) => [
          profile.user_id,
          profile.biografia ?? '',
        ]),
      );

      setUsers(
        userRows.map((row: SupabaseUserRow) => {
          const mapped = mapSupabaseUserToAppUser(row);
          return { ...mapped, bio: bios.get(mapped.id) ?? '' };
        }),
      );

      const teacherById = new Map(
        userRows.map((row: { id: string; nome_completo: string | null }) => [
          row.id,
          row.nome_completo ?? '',
        ]),
      );
      setCourses(
        courseRows.map((row: Record<string, unknown>) => ({
          id: String(row.id),
          title: String(row.title ?? 'Curso sem título'),
          description: (row.description as string | null) ?? null,
          duration: (row.duration as string | null) ?? null,
          status: (row.status as AdminCourse['status']) ?? null,
          price: row.price === null || row.price === undefined ? null : Number(row.price),
          teacherId: (row.teacher_id as string | null) ?? null,
          teacherName: (row.teacher_id as string | null)
            ? (teacherById.get(String(row.teacher_id)) ?? null)
            : null,
          createdAt: (row.created_at as string | null) ?? null,
        })),
      );

      const nameById = new Map(
        userRows.map((row: { id: string; nome_completo: string | null }) => [
          row.id,
          row.nome_completo ?? '',
        ]),
      );
      const titleById = new Map(
        courseRows.map((row: { id: string; title: string }) => [row.id, row.title]),
      );
      setCertificates(
        certificateRows.map((row: Record<string, unknown>) => ({
          id: String(row.id),
          verificationCode: String(row.codigo_validacao),
          recipientName: nameById.get(String(row.student_id)) || 'Titular por identificar',
          courseName: titleById.get(String(row.course_id)) || 'Curso por identificar',
          issuedAt: String(row.emitido_em),
          finalGrade:
            row.final_grade === null || row.final_grade === undefined
              ? null
              : Number(row.final_grade),
          pdfUrl: (row.certificate_pdf_url as string | null) ?? null,
        })),
      );

      setEnrollments(
        enrollmentRows.map((row: { id: string; course_id: string; status: string | null }) => ({
          id: row.id,
          courseId: row.course_id,
          status: row.status,
        })),
      );

      if (userId) {
        const notificationsResult = await supabase
          .from('notifications')
          .select('id, text, created_at, read')
          .eq('user_id', userId)
          .order('created_at', { ascending: false });
        const notificationRows = must(notificationsResult) ?? [];
        setNotifications(notificationRows as AdminNotification[]);
      }

      setDataStatus('ready');
    } catch (error) {
      setDataStatus('error');
      setDataError(describeFailure(error));
    }
  }, [userId]);

  useEffect(() => {
    void loadDatabase();
  }, [loadDatabase]);

  // Candidaturas por tratar: o painel informa, e a entrada faz uma leitura.
  useEffect(() => {
    countPendingApplications()
      .then(setPendingApplications)
      .catch(() => setPendingApplications(0));
  }, []);

  // Contagem de mensagens não lidas, mantida por realtime.
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;

    const refresh = async () => {
      try {
        const partners = await messageService.getConversationPartners(userId);
        if (!cancelled)
          setUnreadMessages(
            partners.reduce((total, partner) => total + (partner.unreadCount || 0), 0),
          );
      } catch {
        if (!cancelled) setUnreadMessages(0);
      }
    };

    void refresh();
    const channel = supabase
      .channel('admin-unread-count')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'messages' },
        () => void refresh(),
      )
      .subscribe();

    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, [userId]);

  const registerApplicant = (application: Application) => {
    setApplicantPrefill({
      name: application.nome_completo,
      email: application.email,
      phone: application.telefone ?? '',
    });
    setActiveTab('utilizadores');
  };

  const signOutToLogin = async () => {
    await signOut().catch(() => undefined);
    setCurrentUser(null);
    setCurrentPage('login');
  };

  const navigate = (id: string) => setActiveTab(id as AdminTab);

  return (
    <DashboardShell
      portalId="multiplus-admin-portal"
      mainId="admin-main-content"
      isDarkMode={isDarkMode}
      contentWidth="wide"
      contentMode={activeTab === 'mensagens' ? 'fill' : 'scroll'}
      sidebar={
        <DashboardSidebar
          id="admin-sidebar"
          label="Menu de administração"
          areaLabel="Administração"
          groups={adminNav(pendingApplications)}
          activeId={activeTab}
          isOpen={mobileSidebarOpen}
          user={currentUser}
          onClose={() => setMobileSidebarOpen(false)}
          onNavigate={navigate}
          onAccount={() => setActiveTab('conta')}
          onSignOut={signOutToLogin}
        />
      }
      topbar={
        <DashboardTopbar
          title={ADMIN_TAB_TITLES[activeTab]}
          sidebarId="admin-sidebar"
          onOpenSidebar={() => setMobileSidebarOpen(true)}
          isDarkMode={isDarkMode}
          onToggleTheme={toggleTheme}
          unreadMessages={unreadMessages}
          onMessages={() => setActiveTab('mensagens')}
          unreadNotifications={notifications.filter((item) => !item.read).length}
          onNotifications={() => setActiveTab('notificacoes')}
          user={currentUser}
          onAccount={() => setActiveTab('conta')}
          onSettings={() => setActiveTab('configuracoes')}
          onSignOut={signOutToLogin}
        />
      }
    >
      {dataStatus === 'error' ? (
        <ErrorState
          title="Não foi possível ler os dados da academia"
          description={dataError}
          onRetry={() => void loadDatabase()}
        />
      ) : (
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activeTab}
            initial={reduceMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
            className="space-y-6 sm:space-y-8"
          >
            {activeTab === 'dashboard' && (
              <AdminOverview
                users={users}
                courses={courses}
                enrollments={enrollments}
                certificates={certificates}
                onNavigate={(tab) => setActiveTab(tab as AdminTab)}
                loading={dataStatus === 'loading'}
              />
            )}

            {activeTab === 'utilizadores' && (
              <AdminUsersPage
                users={users}
                onRefresh={loadDatabase}
                prefill={applicantPrefill}
                onPrefillConsumed={() => setApplicantPrefill(null)}
              />
            )}

            {activeTab === 'atividade' && (
              <Suspense
                fallback={<Skeleton className="h-[420px] w-full rounded-2xl" aria-hidden="true" />}
              >
                <UsersActivityPage
                  onOpenUser={(id, name) => setRecord({ id, name })}
                  onNavigate={(tab) => setActiveTab(tab as AdminTab)}
                />
              </Suspense>
            )}

            {activeTab === 'candidaturas' && (
              <AdminApplicationsPanel
                onRegisterApplicant={registerApplicant}
                onPendingCount={setPendingApplications}
              />
            )}

            {activeTab === 'cursos' && (
              <AdminCoursesPage courses={courses} onRefresh={loadDatabase} />
            )}

            {activeTab === 'estrutura' && <AcademicStructurePage courses={courses} users={users} />}

            {activeTab === 'certificados' && (
              <AdminCertificatesPage certificates={certificates} onRefresh={loadDatabase} />
            )}

            {activeTab === 'notificacoes' && (
              <NotificationCenter
                notifications={notifications}
                onNotificationsChange={setNotifications}
              />
            )}

            {/* Um ecrã, três permissões: o mesmo chat do aluno e do professor. */}
            {activeTab === 'mensagens' && (
              <div className="flex h-full min-h-0 flex-col gap-3">
                <AnnouncementsBoard role="ADMIN" canCompose />
                <div className="min-h-0 flex-1">
                  <MessagesWorkspace role="ADMIN" />
                </div>
              </div>
            )}

            {activeTab === 'auditoria' && <AdminAuditLogPage />}

            {activeTab === 'integracoes' && (
              <section className="ledger-panel p-6">
                <p className="ledger-eyebrow">Serviços ligados</p>
                <h2 className="mt-2 font-serif text-xl font-semibold text-ink-900 dark:text-white">
                  Integrações
                </h2>
                <p className="mt-2 max-w-prose text-sm text-muted-strong">
                  O que a academia usa para existir online. Este ecrã descreve o que está
                  contratado; não altera nada.
                </p>
                <ul className="mt-6 grid gap-3 md:grid-cols-3">
                  {[
                    {
                      name: 'Supabase',
                      role: 'Contas, dados e ficheiros',
                      note: 'Base de dados e autenticação',
                    },
                    { name: 'Vercel', role: 'Publicação do site', note: 'Alojamento e CDN' },
                    { name: 'Cloudinary', role: 'Imagens', note: 'Optimização de media' },
                  ].map((service) => (
                    <li
                      key={service.name}
                      className="rounded-xl border border-cream-250 bg-cream-200 p-4 dark:border-ink-750 dark:bg-ink-950"
                    >
                      <p className="text-sm font-semibold text-ink-900 dark:text-white">
                        {service.name}
                      </p>
                      <p className="mt-1 text-sm text-muted-strong">{service.role}</p>
                      <p className="mt-2 font-mono text-2xs text-muted-strong">{service.note}</p>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {activeTab === 'conta' && (
              <AccountPanel />
            )}

            {activeTab === 'configuracoes' && (
              <AdminSettingsPage isDarkMode={isDarkMode} onThemeMode={setThemeMode} />
            )}
          </motion.div>
        </AnimatePresence>
      )}

      {record && (
        <Suspense fallback={null}>
          <UserRecordDialog
            userId={record.id}
            fallbackName={record.name}
            onClose={() => setRecord(null)}
            onChanged={() => void loadDatabase()}
          />
        </Suspense>
      )}
    </DashboardShell>
  );
}
