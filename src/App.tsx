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
import NotFoundPanel from './components/NotFoundPanel';
import ApplicationModal from './components/ApplicationModal';
import { useAuth } from './components/auth/AuthProvider';
import { supabase } from './lib/supabase/client';
import ProtectedRoute from './components/auth/ProtectedRoute';
import SplashScreen from './components/ui/SplashScreen';
import AppExperiencePrompt from './components/ui/AppExperiencePrompt';
import { usePageRoute } from './lib/router';
import { portalForAccount } from './lib/account/portalFor';
import { activityTracker } from './lib/activity/tracker';

const StudentPortal = lazy(() => import('./components/StudentPortal'));
const InstructorPortal = lazy(() => import('./components/InstructorPortal'));
const AdminPortal = lazy(() => import('./components/AdminPortal'));

// «A minha conta» é página do painel, não do site: sem navbar nem rodapé de
// marketing à volta.
const PORTAL_PAGES: PageId[] = [
  'student-dashboard',
  'instructor-dashboard',
  'admin-dashboard',
  'account',
  // `/mensagens` é o painel, no separador das mensagens: sem cabeçalho nem
  // rodapé do site à volta.
  'messages',
];

export default function App() {
  const { user: currentUser } = useAuth();
  const [currentPage, setCurrentPage] = usePageRoute();
  const [courses, setCourses] = useState<any[]>([]);
  const [verificationCode, setVerificationCode] = useState<string>('');

  const [isSignUpOpen, setIsSignUpOpen] = useState(false);

  // Cada página aberta por uma conta com sessão fica registada — é assim que a
  // administração sabe «quando acedeu» e «que páginas viu». Só conta quando há
  // sessão, e a mesma página dentro de 15 s é a mesma visita.
  useEffect(() => {
    activityTracker.pageView(`${window.location.pathname}${window.location.search}`);
  }, [currentPage]);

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

  const isPortalPage = PORTAL_PAGES.includes(currentPage);
  const isAuthPage = currentPage === 'login' || currentPage === 'register';

  // A conta abre dentro do painel do papel — o mesmo painel de sempre, com o
  // separador «A minha conta» posto. Um só painel por pessoa, não uma página
  // solta com o cabeçalho e o rodapé do site.
  const renderAccountInPortal = () => {
    switch (portalForAccount(currentUser?.role)) {
      case 'admin':
        return <AdminPortal setCurrentPage={setCurrentPage} initialTab="conta" />;
      case 'instructor':
        return <InstructorPortal setCurrentPage={setCurrentPage} initialTab="conta" />;
      default:
        return (
          <StudentPortal
            setCurrentPage={setCurrentPage}
            setVerificationCode={setVerificationCode}
            initialTab="conta"
          />
        );
    }
  };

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
      case 'account':
        return (
          <ProtectedRoute allowedRoles={['ALUNO', 'PROFESSOR', 'ADMIN']} setCurrentPage={setCurrentPage}>
            {renderAccountInPortal()}
          </ProtectedRoute>
        );
      case 'messages': {
        // `/mensagens` abre o painel de cada papel no separador certo. Sem isto,
        // o endereço caía no `default` e mostrava a página inicial — e recarregar
        // a página de mensagens levava ao site, não às mensagens.
        const role = currentUser?.role;
        if (role === 'ADMIN') {
          return (
            <ProtectedRoute allowedRoles={['ADMIN']} setCurrentPage={setCurrentPage}>
              <AdminPortal setCurrentPage={setCurrentPage} initialTab="mensagens" />
            </ProtectedRoute>
          );
        }
        if (role === 'PROFESSOR') {
          return (
            <ProtectedRoute allowedRoles={['PROFESSOR']} setCurrentPage={setCurrentPage}>
              <InstructorPortal setCurrentPage={setCurrentPage} initialTab="mensagens" />
            </ProtectedRoute>
          );
        }
        return (
          <ProtectedRoute allowedRoles={['ALUNO', 'PROFESSOR', 'ADMIN']} setCurrentPage={setCurrentPage}>
            <StudentPortal setCurrentPage={setCurrentPage} setVerificationCode={setVerificationCode} initialTab="messages" />
          </ProtectedRoute>
        );
      }
      case 'verify-certificate':
        return (
          <VerifyCertificatePanel
            setCurrentPage={setCurrentPage}
            verificationCode={verificationCode}
            setVerificationCode={setVerificationCode}
          />
        );
      case 'not-found':
        return <NotFoundPanel setCurrentPage={setCurrentPage} />;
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
