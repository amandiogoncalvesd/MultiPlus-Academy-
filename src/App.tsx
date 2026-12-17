import { useEffect, useState, lazy, Suspense } from 'react';
import { PageId } from './types';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import HomePanel from './components/HomePanel';
import AboutPanel from './components/AboutPanel';
import CoursesPanel from './components/CoursesPanel';
import InstructorsPanel from './components/InstructorsPanel';
import BlogPanel from './components/BlogPanel';
import ContactPanel from './components/ContactPanel';
import LoginPanel from './components/LoginPanel';
import VerifyCertificatePanel from './components/VerifyCertificatePanel';
import AccountPanel from './components/account/AccountPanel';
import ApplicationModal from './components/ApplicationModal';
import { useAuth } from './components/auth/AuthProvider';
import { supabase } from './lib/supabase/client';
import ProtectedRoute from './components/auth/ProtectedRoute';
import SplashScreen from './components/ui/SplashScreen';
import AppExperiencePrompt from './components/ui/AppExperiencePrompt';
import { usePageRoute } from './lib/router';

const StudentPortal = lazy(() => import('./components/StudentPortal'));
const DashboardComponentsDemo = lazy(() => import('./components/dashboard/DashboardComponentsDemo'));
const InstructorPortal = lazy(() => import('./components/InstructorPortal'));
const AdminPortal = lazy(() => import('./components/AdminPortal'));
const MessagesPage = lazy(() => import('./components/MessagesPage'));

const PORTAL_PAGES: PageId[] = ['student-dashboard', 'instructor-dashboard', 'admin-dashboard', 'messages'];

export default function App() {
  const { user: currentUser } = useAuth();
  const [currentPage, setCurrentPage] = usePageRoute();
  const [previousDashboardPage, setPreviousDashboardPage] = useState<PageId>('admin-dashboard');
  const [courses, setCourses] = useState<any[]>([]);
  const [verificationCode, setVerificationCode] = useState<string>('');

  const [isSignUpOpen, setIsSignUpOpen] = useState(false);

  // Programas publicados — alimentam o formulário de candidatura.
  useEffect(() => {
    let active = true;
    supabase
      .from('courses')
      .select('id, titulo, title, duracao, duration')
      .eq('status', 'PUBLISHED')
      .then(({ data, error }) => {
        if (active && !error && data) setCourses(data);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (['admin-dashboard', 'instructor-dashboard', 'student-dashboard'].includes(currentPage)) {
      setPreviousDashboardPage(currentPage);
    }
  }, [currentPage]);

  const isPortalPage = PORTAL_PAGES.includes(currentPage);
  const isAuthPage = currentPage === 'login' || currentPage === 'register';

  const renderActivePage = () => {
    switch (currentPage) {
      case 'home':
        return <HomePanel setCurrentPage={setCurrentPage} onOpenSignUp={() => setIsSignUpOpen(true)} />;
      case 'about':
        return <AboutPanel setCurrentPage={setCurrentPage} />;
      case 'courses':
        return <CoursesPanel setCurrentPage={setCurrentPage} onOpenSignUp={() => setIsSignUpOpen(true)} />;
      case 'instructors':
        return <InstructorsPanel setCurrentPage={setCurrentPage} />;
      case 'blog':
        return <BlogPanel setCurrentPage={setCurrentPage} />;
      case 'contact':
        return <ContactPanel setCurrentPage={setCurrentPage} />;
      case 'login':
      case 'register':
        return <LoginPanel setCurrentPage={setCurrentPage} />;
      case 'student-dashboard':
        return (
          <ProtectedRoute allowedRoles={['ALUNO', 'PROFESSOR', 'ADMIN']} setCurrentPage={setCurrentPage}>
            <StudentPortal setCurrentPage={setCurrentPage} setVerificationCode={setVerificationCode} />
          </ProtectedRoute>
        );
      case 'instructor-dashboard':
        return (
          <ProtectedRoute allowedRoles={['PROFESSOR', 'ADMIN']} setCurrentPage={setCurrentPage}>
            <InstructorPortal setCurrentPage={setCurrentPage} />
          </ProtectedRoute>
        );
      case 'admin-dashboard':
        return (
          <ProtectedRoute allowedRoles={['ADMIN']} setCurrentPage={setCurrentPage}>
            <AdminPortal setCurrentPage={setCurrentPage} />
          </ProtectedRoute>
        );
      case 'demo':
        return <DashboardComponentsDemo />;
      case 'account':
        return <AccountPanel setCurrentPage={setCurrentPage} />;
      case 'verify-certificate':
        return (
          <VerifyCertificatePanel
            setCurrentPage={setCurrentPage}
            verificationCode={verificationCode}
            setVerificationCode={setVerificationCode}
          />
        );
      case 'messages':
        return (
          <ProtectedRoute allowedRoles={['ALUNO', 'PROFESSOR', 'ADMIN']} setCurrentPage={setCurrentPage}>
            <MessagesPage setCurrentPage={setCurrentPage} previousDashboardPage={previousDashboardPage} />
          </ProtectedRoute>
        );
      default:
        return <HomePanel setCurrentPage={setCurrentPage} onOpenSignUp={() => setIsSignUpOpen(true)} />;
    }
  };

  return (
    <>
      <a href="#main-content" className="skip-link">
        Saltar para o conteúdo principal
      </a>
      <div id="multiplus-portal-root" className="flex min-h-screen flex-col bg-background font-sans text-foreground antialiased">
        {!isPortalPage && !isAuthPage && (
          <Navbar
            currentPage={currentPage}
            setCurrentPage={setCurrentPage}
            onOpenSignUp={() => setIsSignUpOpen(true)}
          />
        )}

        {isPortalPage || isAuthPage ? (
          <main id="main-content" tabIndex={-1} className="flex flex-grow flex-col">
            <Suspense fallback={<SplashScreen label="A carregar o painel…" />}>{renderActivePage()}</Suspense>
          </main>
        ) : (
          <main
            id="main-content"
            tabIndex={-1}
            key={currentPage}
            className="flex flex-grow flex-col animate-[mp-page-in_260ms_var(--ease-out-soft)]"
          >
            <Suspense fallback={<SplashScreen />}>{renderActivePage()}</Suspense>
          </main>
        )}

        {/* Na página inicial, durante a época, o rodapé reduz-se ao que serve
            para navegar. Nas restantes páginas mantém-se completo. */}
        {!isPortalPage && <Footer setCurrentPage={setCurrentPage} seasonal={currentPage === 'home'} />}

        <ApplicationModal
          open={isSignUpOpen}
          onClose={() => setIsSignUpOpen(false)}
          courses={courses}
        />

        <AppExperiencePrompt enabled={isPortalPage} />
      </div>
    </>
  );
}
