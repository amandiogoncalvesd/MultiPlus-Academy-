import React, { useState, useEffect, useCallback, FormEvent } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { PageId, User, Course } from '../types';
import { useAuth } from './auth/AuthProvider';
import { supabase } from '../lib/supabase/client';
import { academicService } from '../services/supabase/academicService';
import { useTheme } from '../contexts/ThemeContext';
import { messageService } from '../services/supabase/messageService';
import { useToast } from './ui/Toast';
import { MessageSquare, Bell, Sun, Moon } from 'lucide-react';

import { 
  Award, 
  Users, 
  BookOpen, 
  ClipboardList, 
  Plus, 
  CheckCircle, 
  Briefcase, 
  Activity, 
  ShieldAlert, 
  Send, 
  Lock, 
  Clock, 
  PlusCircle, 
  Search, 
  CheckCheck,
  Smartphone,
  Video,
  FileText,
  Calendar,
  BarChart2,
  User as UserIcon,
  Settings,
  LogOut,
  ChevronRight,
  Trash2,
  Edit2,
  Eye,
  FileDown,
  Upload,
  Layers,
  Settings2,
  Sparkles,
  QrCode,
  ExternalLink,
  HelpCircle,
  Copy,
  FolderOpen,
  Filter,
  Menu,
  ChevronDown,
  X
} from 'lucide-react';

// Import modular panels
import InstructorDashboardTab from './instructor/InstructorDashboardTab';
import InstructorCoursesTab from './instructor/InstructorCoursesTab';
import InstructorStudentsTab from './instructor/InstructorStudentsTab';
import InstructorEvaluationsTab from './instructor/InstructorEvaluationsTab';
import InstructorCalendarTab from './instructor/InstructorCalendarTab';
import InstructorAcademicWorkspace from './instructor/InstructorAcademicWorkspace';
import InstructorProgressTab from './instructor/InstructorProgressTab';
import InstructorMessagesTab from './instructor/InstructorMessagesTab';
import { courseService } from '../services/supabase/courseService';
import { useTeacherEvaluations } from '../hooks/useTeacherEvaluations';
import CertificateIssueModal from './certificates/CertificateIssueModal';
import DashboardShell from './dashboard/DashboardShell';
import DashboardSidebar from './dashboard/DashboardSidebar';
import DashboardTopbar from './dashboard/DashboardTopbar';
import ThemeChoice from './dashboard/ThemeChoice';
import { INSTRUCTOR_TAB_TITLES, instructorNav, type InstructorTab } from './instructor/tabs';
import InstructorNotificationPopover from './instructor/InstructorNotificationPopover';
import AccountPanel from './account/AccountPanel';
import CategoryPicker from './course/CategoryPicker';
import { formatKz, parseKz } from '../lib/utils/currency';

interface InstructorPortalProps {
  setCurrentPage: (page: PageId) => void;
  /** Abre o painel já n'«A minha conta» (link directo `/conta`). */
  initialTab?: InstructorTab;
}

export default function InstructorPortal({
  setCurrentPage,
  initialTab
}: InstructorPortalProps) {
  const { user: currentUser, updateUser: setCurrentUser } = useAuth();
  const { signOut } = useAuth();
  const toast = useToast();
  
  // Navigation active tab index
  const [activeTab, setActiveTab] = useState<string>(initialTab ?? 'dashboard');

  // `/conta` pode chegar com o painel já montado; o separador acompanha.
  useEffect(() => {
    if (initialTab) setActiveTab(initialTab);
  }, [initialTab]);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Global Sync variables reading from MultiPlus database with fallbacks
  const [courses, setCourses] = useState<Course[]>([]);

  const [students, setStudents] = useState<User[]>([]);
  const [enrollments, setEnrollments] = useState<any[]>([]);
  const [certificatesCount, setCertificatesCount] = useState<number>(0);
  const [lessonsCount, setLessonsCount] = useState<number>(0);

  // Preference settings & notifications
  const [notifications, setNotifications] = useState<any[]>([]);
  const [showNotificationsMenu, setShowNotificationsMenu] = useState(false);

  // Quick access unread messages count
  const [unreadMessagesCount, setUnreadMessagesCount] = useState(0);

  const fetchUnreadMessagesCount = useCallback(async () => {
    if (!currentUser?.id) return;
    try {
      const parts = await messageService.getConversationPartners(currentUser.id);
      setUnreadMessagesCount(parts.reduce((total, partner) => total + (partner.unreadCount || 0), 0));
    } catch {
      setUnreadMessagesCount(0);
    }
  }, [currentUser?.id]);

  // 8. Consolidated Realtime subscription

  const loadDatabase = useCallback(async () => {
    try {
      // 1. Load Courses
      const liveCourses = currentUser 
        ? (currentUser.role === 'ADMIN' 
            ? (await supabase.from('courses').select('*').then(({ data }) => data || []))
            : await courseService.getTeacherCourses(currentUser.id))
        : [];

      // Nada de horários, modalidades ou preços inventados: o painel mostra o
      // que está na base e deixa vazio o que ninguém preencheu.
      setCourses(liveCourses.map((c: any) => ({
        id: c.id,
        slug: c.slug || c.id,
        title: c.title,
        subtitle: c.description || '',
        summary: c.description || '',
        duration: c.duration || '',
        hours: '',
        language: '',
        price: formatKz(c.price) || '',
        targetAudience: [],
        modules: [],
        teacher_id: c.teacher_id,
        status: c.status,
        level: c.level || '',
        category: c.category || ''
      })));

      // 2. Load only enrollments and students from the teacher's own courses.
      const courseIds = liveCourses.map((course: any) => course.id);
      if (courseIds.length) {
        const { data: enrollData } = await supabase
          .from('enrollments')
          .select('student_id, course_id, progress_percent, status, data_inicio, student:users(id, email, nome_completo, foto_perfil, telefone, status)')
          .in('course_id', courseIds);
        const uniqueStudents = new Map<string, User>();
        (enrollData || []).forEach((enrollment: any) => {
          const student = enrollment.student;
          if (student && !uniqueStudents.has(student.id)) uniqueStudents.set(student.id, {
            id: student.id, email: student.email, firstName: student.nome_completo?.split(' ')[0] || '', lastName: student.nome_completo?.split(' ').slice(1).join(' ') || '', role: 'ALUNO', status: student.status || 'ACTIVE', streak: 0, longestStreak: 0, totalHoursLearned: 0, avatarUrl: student.foto_perfil || '', phone: student.telefone || ''
          });
        });
        setStudents([...uniqueStudents.values()]);
        setEnrollments((enrollData || []).map((enrollment: any) => ({ userId: enrollment.student_id, courseId: enrollment.course_id, progressPercent: enrollment.progress_percent || 0, status: enrollment.status, enrolledAt: enrollment.data_inicio?.slice(0, 10) || '' })));
      } else {
        setStudents([]);
        setEnrollments([]);
      }

      // 4. Load certificates count
      const { count: certsCount, error: certsErr } = courseIds.length ? await supabase
        .from('certificates')
        .select('*', { count: 'exact', head: true })
        .in('course_id', courseIds) : { count: 0, error: null };
      if (!certsErr && certsCount !== null) {
        setCertificatesCount(certsCount);
      }

      // 5. Load lessons count
      const { count: totalLessons, error: lessonsErr } = courseIds.length ? await supabase
        .from('lessons')
        .select('*', { count: 'exact', head: true })
        .in('course_id', courseIds) : { count: 0, error: null };
      if (!lessonsErr && totalLessons !== null) {
        setLessonsCount(totalLessons);
      } else {
        setLessonsCount(0);
      }

      // 6. Load notifications
      if (currentUser?.id) {
        const { data: notifsData } = await supabase
          .from('notifications')
          .select('*')
          .eq('user_id', currentUser.id)
          .order('created_at', { ascending: false })
          .limit(20);
        setNotifications(notifsData || []);
      }
    } catch (err) {
      console.warn('Error fetching instructor data from Supabase:', err);
    }
  }, [currentUser]);

  useEffect(() => {
    if (!currentUser?.id) return;
    fetchUnreadMessagesCount();

    const channel = supabase
      .channel('instructor-portal-realtime')
      // Listen to messages table to update unread count and fetch database
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'messages' },
        () => {
          fetchUnreadMessagesCount();
        }
      )
      // Listen to notifications table for user specific notifications
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${currentUser.id}` },
        () => {
          // Re-load notifications
          supabase.from('notifications')
            .select('*')
            .eq('user_id', currentUser.id)
            .order('created_at', { ascending: false })
            .limit(20)
            .then(({ data }) => {
              setNotifications(data || []);
            });
        }
      )
      // Listen to courses table to update courses list
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'courses' },
        () => {
          loadDatabase();
        }
      )
      // Listen to enrollments table to update students and enrollments
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'enrollments' },
        () => {
          loadDatabase();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [currentUser?.id, fetchUnreadMessagesCount, loadDatabase]);

  const { isDarkMode, toggleTheme } = useTheme();
  const reduceMotion = useReducedMotion();

  // 3. New Course creation Form States — vazios. O que o professor não escrever
  // não é inventado pelo formulário.
  const [newCourseTitle, setNewCourseTitle] = useState('');
  const [newCourseSubtitle, setNewCourseSubtitle] = useState('');
  const [newCoursePrice, setNewCoursePrice] = useState('');
  const [newCourseCategory, setNewCourseCategory] = useState('');
  const [newCourseDuration, setNewCourseDuration] = useState('');

  // 4. Curriculum planner tree modular states
  const [selectedPlannerCourse, setSelectedPlannerCourse] = useState('');
  const [plannerModules, setPlannerModules] = useState<any[]>([]);
  const [newPlannerModuleTitle, setNewPlannerModuleTitle] = useState('');

  // 5. Library files repository states
  const [libraryCategory, setLibraryCategory] = useState<'all' | 'pdf' | 'docx' | 'audio'>('all');
  const [libraryFiles, setLibraryFiles] = useState<any[]>([]);
  const [newLibraryFileName, setNewLibraryFileName] = useState('');

  // 6. Certificados code verification states
  const [showCertificateIssueModal, setShowCertificateIssueModal] = useState(false);
  const [preselectedStudentId, setPreselectedStudentId] = useState('');

  // Carrega ao entrar e sempre que a conta estiver pronta. Antes corria uma vez
  // no primeiro render — se a sessão ainda estivesse a restaurar, os cursos
  // ficavam vazios até alguém mudar de separador.
  useEffect(() => {
    void loadDatabase();
  }, [loadDatabase]);

  // Callback to adjust accounts
  const toggleStudentStatus = async (userId: string, currentStatus: string) => {
    try {
      const nextStatus = currentStatus === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
      const { error } = await supabase
        .from('users')
        .update({ status: nextStatus })
        .eq('id', userId);

      if (error) throw error;
      await loadDatabase();
      toast.success(`Estado da matrícula reajustado no Supabase para ${nextStatus}.`);
    } catch (e: any) {
      console.error('Erro ao reajustar matrícula:', e);
      toast.error(`Erro ao reajustar matrícula: ${e.message || e}`);
    }
  };

  // Dynamic certificate issuer
  const emitCertificateForStudent = async (userId: string) => {
    setPreselectedStudentId(userId);
    setShowCertificateIssueModal(true);
  };

  // Add course from wizard creator
  const handleAddNewCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = newCourseTitle.trim();
    if (!title) return;
    if (!newCourseCategory) {
      toast.error('Escolha uma categoria — se ainda não houver nenhuma, crie a primeira.');
      return;
    }

    try {
      await academicService.createCourse({
        title,
        description: newCourseSubtitle.trim(),
        duration: newCourseDuration.trim(),
        category: newCourseCategory,
        price: parseKz(newCoursePrice),
        status: 'DRAFT',
        teacher_id: currentUser?.id
      });

      toast.success('Curso criado como rascunho. Complete o programa em «Meus cursos».');

      setNewCourseTitle('');
      setNewCourseSubtitle('');
      setNewCoursePrice('');
      setNewCourseDuration('');
      await loadDatabase();
      setActiveTab('cursos');
    } catch (err: any) {
      console.error('Erro ao criar o curso:', err);
      toast.error('Não foi possível criar o curso. Tente novamente.');
    }
  };

  // Add module to planner
  const handleAddPlannerModule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlannerModuleTitle.trim()) return;

    setPlannerModules([
      ...plannerModules,
      {
        number: `Mês ${plannerModules.length + 1}`,
        title: newPlannerModuleTitle,
        lessonsCount: 0
      }
    ]);
    setNewPlannerModuleTitle('');
    toast.success('Nova categoria de ementa anexada no mapa lógico.');
  };

  // File Repository uploads simulator
  const handleUploadLibraryFile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLibraryFileName.trim()) return;
    const isPDF = newLibraryFileName.toLowerCase().endsWith('.pdf');
    const isDocx = newLibraryFileName.toLowerCase().endsWith('.docx');

    setLibraryFiles([
      {
        id: Date.now(),
        name: newLibraryFileName,
        type: isPDF ? 'pdf' : isDocx ? 'docx' : 'audio',
        size: '1.2 MB',
        date: new Date().toISOString().slice(0, 10)
      },
      ...libraryFiles
    ]);
    setNewLibraryFileName('');
    toast.success('Documento adicionado à biblioteca comum dos formandos!');
  };

  // Certificados validation hash test
  // Derived variables
  const { pendingCount: pendingGreads } = useTeacherEvaluations(currentUser?.id);
  const completionRate = enrollments.length ? Math.round(enrollments.reduce((sum: number, enrollment: any) => sum + (Number(enrollment.progressPercent) || 0), 0) / enrollments.length) : 0;

  // O menu lateral diz `messages`; a página dentro do painel chama-se
  // `mensagens`. O chat vive no separador, não numa página fora do andaime.
  const navigate = (id: string) => {
    setActiveTab((id === 'messages' ? 'mensagens' : id) as InstructorTab);
  };

  const signOutToLogin = async () => {
    await signOut().catch(() => undefined);
    setCurrentUser(null);
    setCurrentPage('login');
  };

  return (
    <>
    <DashboardShell
      portalId="multiplus-instructor-portal"
      mainId="instructor-main-content"
      isDarkMode={isDarkMode}
      contentMode={activeTab === 'mensagens' ? 'fill' : 'scroll'}
      sidebar={<DashboardSidebar
        id="instructor-sidebar"
        label="Menu do professor"
        areaLabel="Área do professor"
        groups={instructorNav()}
        activeId={activeTab}
        isOpen={mobileSidebarOpen}
        user={currentUser}
        onClose={() => setMobileSidebarOpen(false)}
        onNavigate={navigate}
        onAccount={() => setActiveTab('conta')}
        onSignOut={signOutToLogin}
      />}
      topbar={<DashboardTopbar
        title={INSTRUCTOR_TAB_TITLES[activeTab as InstructorTab]}
        sidebarId="instructor-sidebar"
          onOpenSidebar={() => setMobileSidebarOpen(true)}
        isDarkMode={isDarkMode}
        onToggleTheme={toggleTheme}
        unreadMessages={unreadMessagesCount}
        onMessages={() => setActiveTab('mensagens')}
        unreadNotifications={notifications.filter((notification) => !notification.read).length}
        onNotifications={() => setShowNotificationsMenu(true)}
        user={currentUser}
        onAccount={() => setActiveTab('conta')}
        onSettings={() => setActiveTab('configuracoes')}
        onSignOut={signOutToLogin}
      />}
    >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={activeTab}
              initial={reduceMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
              className="space-y-6 sm:space-y-8"
            >
          {/* RENDER MODULAR SUB-COMPONENTS & DIRECT CUSTOM SECTIONS */}
          
          {/* TAB 1: DASHBOARD */}
          {activeTab === 'dashboard' && (
            <InstructorDashboardTab
              currentUser={currentUser}
              courses={courses}
              students={students}
              enrollments={enrollments}
              recentNotifications={notifications}
              evaluationsPendingCount={pendingGreads}
              certificatesIssuedCount={certificatesCount}
              completionRate={completionRate}
              onNavigate={(tab) => setActiveTab(tab)}
              lessonsCount={lessonsCount}
            />
          )}

          {/* TAB 2: MEUS CURSOS */}
          {activeTab === 'cursos' && (
            <InstructorCoursesTab
              courses={courses}
              onNavigateToCreate={() => setActiveTab('criar-curso')}
              onUpdateCourses={(updated) => setCourses(updated)}
              onRefresh={loadDatabase}
            />
          )}

          {/* TAB 3: CRIAR CURSO */}
          {activeTab === 'criar-curso' && (
            <div className="ledger-panel space-y-6 p-6 text-left">
              <div>
                <p className="text-2xs ledger-eyebrow">Novo programa</p>
                <h3 className="mt-1 font-serif text-lg font-semibold text-ink-900 dark:text-cream-100">Criar curso</h3>
                <p className="mt-1 max-w-xl text-xs leading-relaxed text-muted-strong">
                  O curso nasce em rascunho e só aparece aos alunos quando o publicar. As aulas, os
                  materiais e as matrículas completam-se depois, em «Meus cursos».
                </p>
              </div>

              <form onSubmit={handleAddNewCourse} className="space-y-4">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label htmlFor="new-course-title" className="mb-1 block text-2xs ledger-eyebrow">Título do curso</label>
                    <input
                      id="new-course-title"
                      type="text"
                      required
                      maxLength={120}
                      placeholder="Ex.: Inglês para entrevistas de trabalho"
                      value={newCourseTitle}
                      onChange={(e) => setNewCourseTitle(e.target.value)}
                      className="w-full rounded-xl border border-gray-200 bg-cream-200 p-2.5 text-xs text-body focus:border-gold-600 dark:border-ink-800 dark:bg-ink-900 dark:text-cream-100"
                    />
                  </div>

                  <div>
                    <label htmlFor="new-course-description" className="mb-1 block text-2xs ledger-eyebrow">Descrição breve</label>
                    <input
                      id="new-course-description"
                      type="text"
                      maxLength={160}
                      placeholder="Uma ou duas frases sobre o programa"
                      value={newCourseSubtitle}
                      onChange={(e) => setNewCourseSubtitle(e.target.value)}
                      className="w-full rounded-xl border border-gray-200 bg-cream-200 p-2.5 text-xs text-body focus:border-gold-600 dark:border-ink-800 dark:bg-ink-900 dark:text-cream-100"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label htmlFor="new-course-price" className="mb-1 block text-2xs ledger-eyebrow">Mensalidade (Kz)</label>
                    <input
                      id="new-course-price"
                      type="text"
                      inputMode="numeric"
                      placeholder="Ex.: 450000"
                      value={newCoursePrice}
                      onChange={(e) => setNewCoursePrice(e.target.value)}
                      className="w-full rounded-xl border border-gray-200 bg-cream-200 p-2.5 text-center text-xs font-bold text-body focus:border-gold-600 dark:border-ink-800 dark:bg-ink-900 dark:text-cream-100"
                    />
                    <p className="mt-1 text-2xs text-muted-strong">Em kwanzas. Em branco fica «a combinar».</p>
                  </div>

                  <div>
                    <label htmlFor="new-course-category" className="mb-1 block text-2xs ledger-eyebrow">Categoria</label>
                    <CategoryPicker
                      id="new-course-category"
                      value={newCourseCategory}
                      onChange={setNewCourseCategory}
                    />
                  </div>

                  <div>
                    <label htmlFor="new-course-duration" className="mb-1 block text-2xs ledger-eyebrow">Duração</label>
                    <input
                      id="new-course-duration"
                      type="text"
                      maxLength={40}
                      placeholder="Ex.: 12 semanas"
                      value={newCourseDuration}
                      onChange={(e) => setNewCourseDuration(e.target.value)}
                      className="w-full rounded-xl border border-gray-200 bg-cream-200 p-2.5 text-center text-xs text-body focus:border-gold-600 dark:border-ink-800 dark:bg-ink-900 dark:text-cream-100"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={!newCourseTitle.trim() || !newCourseCategory}
                  className="rounded-xl border-0 bg-ink-900 px-4 py-2 text-xs font-mono font-extrabold uppercase text-cream-100 transition-all hover:bg-gold-600 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-gold-600 dark:text-slate-950 dark:hover:bg-gold-500"
                >
                  Criar curso
                </button>
              </form>
            </div>
          )}


          {/* TAB 6: DIRETÓRIO ALUNOS */}
          {activeTab === 'alunos' && (
            <InstructorStudentsTab
              students={students}
              enrollments={enrollments}
              courses={courses}
              onToggleStatus={toggleStudentStatus}
              onEmitCertificate={emitCertificateForStudent}
              onUpdateStudentsList={(updated) => setStudents(updated)}
            />
          )}



          {/* TAB 8: CORREÇÃO & PROVAS */}
          {activeTab === 'avaliacoes' && (
            <InstructorEvaluationsTab
              students={students}
              courses={courses}
              currentUser={currentUser}
            />
          )}

          {activeTab === 'academico' && <InstructorAcademicWorkspace />}

          {/* TAB 9: EMISSÃO DIPLOMAS */}
          {activeTab === 'certificados' && (
            <section className="ledger-panel mx-auto max-w-4xl p-5 text-left sm:p-6">
              <p className="text-2xs ledger-eyebrow">Credenciais acadêmicas</p>
              <div className="mt-2 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between"><div><h2 className="font-serif text-xl font-semibold text-ink-900 dark:text-cream-100">Emitir certificado</h2><p className="mt-2 max-w-xl text-xs leading-relaxed text-muted-strong">Emita certificados a partir dos dados reais de aluno, curso e conclusão. Os PDFs são tratados pelo fluxo privado de documentos da MultiPlus.</p></div><button onClick={() => { setPreselectedStudentId(''); setShowCertificateIssueModal(true); }} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-gold-600 px-4 text-xs font-mono font-bold uppercase text-ink-900 hover:bg-gold-500"><Award size={15}/>Emitir certificado</button></div>
              <div className="mt-6 rounded-xl border border-dashed border-gray-150 p-6 text-center dark:border-ink-800"><QrCode className="mx-auto text-gold-600" size={22}/><h3 className="mt-3 text-sm font-semibold text-ink-900 dark:text-cream-100">Sem modelo fictício de certificado</h3><p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-muted-strong">Certificados emitidos aparecerão no registro institucional e poderão ser verificados pelo código oficial.</p></div>
            </section>
          )}

          {/* TAB 10: AGENDA LETIVA */}
          {activeTab === 'calendario' && (
            <InstructorCalendarTab courses={courses} />
          )}

          {/* TAB 11: MENSAGENS & MURAL */}
          {activeTab === 'mensagens' && (
            <InstructorMessagesTab
              students={students}
              courses={courses}
              setCurrentPage={setCurrentPage}
            />
          )}

          {/* TAB 12: PROGRESSO POR CURSO E AULA */}
          {activeTab === 'relatorios' && (
            <InstructorProgressTab courses={courses} />
          )}

          {/* «A minha conta»: o mesmo painel dos três papéis, agora dentro do portal
              em vez de uma página do site. */}
          {activeTab === 'conta' && (
            <AccountPanel />
          )}

          {/* Preferências: só o que existe. O alto contraste nunca teve efeito e o
              «registo de integrações» afirmava ligações a serviços que ninguém
              verificou — verde fixo no código. */}
          {activeTab === 'configuracoes' && (
            <section className="ledger-panel mx-auto max-w-2xl space-y-6 p-6 text-left sm:p-8">
              <div>
                <p className="ledger-eyebrow">Preferências</p>
                <h2 className="mt-2 font-serif text-xl font-semibold text-ink-900 dark:text-cream-100">Tema</h2>
              </div>
              <ThemeChoice />
              <p className="border-t border-cream-250 pt-5 text-sm text-muted-strong dark:border-ink-750">
                O perfil, a fotografia e a palavra-passe mudam-se em «A minha conta», no menu do canto superior.
              </p>
            </section>
          )}

            </motion.div>
          </AnimatePresence>
    </DashboardShell>

      {showNotificationsMenu && <InstructorNotificationPopover userId={currentUser?.id} notifications={notifications} onChange={setNotifications} onClose={() => setShowNotificationsMenu(false)} />}

      {showCertificateIssueModal && (
        <CertificateIssueModal
          initialStudentId={preselectedStudentId}
          onClose={() => {
            setShowCertificateIssueModal(false);
            setPreselectedStudentId('');
          }}
          onSave={() => {
            loadDatabase();
            setShowCertificateIssueModal(false);
            setPreselectedStudentId('');
          }}
        />
      )}

    </>
  );
}
