import { useState, FormEvent } from 'react';
import { PageId, UserRole } from '../types';
import { ArrowLeft, Eye, EyeOff, KeyRound, Mail, ShieldCheck, UserCheck, UserPlus } from 'lucide-react';
import { useAuth } from './auth/AuthProvider';
import { consumeReturnTo } from './auth/AuthGuard';
import { Button, Field } from './ui/Primitives';
import { ACADEMY_EMAIL } from '../services/supabase/applicationService';

interface LoginPanelProps {
  setCurrentPage: (page: PageId) => void;
}

export default function LoginPanel({ setCurrentPage }: LoginPanelProps) {
  const { signIn, signUp, resetPassword } = useAuth();
  const [mode, setMode] = useState<'signin' | 'signup' | 'recover'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);

  const isRegister = mode === 'signup';
  const isRecover = mode === 'recover';

  const handleAuth = async (event: FormEvent) => {
    event.preventDefault();
    setErrorMsg('');
    setNotice('');
    setLoading(true);

    try {
      if (isRecover) {
        if (!email.trim()) {
          setErrorMsg('Indique o e-mail da sua conta.');
          return;
        }
        await resetPassword(email.trim());
        setNotice('Se existir uma conta com este e-mail, enviámos um link para definir uma nova palavra-passe. Verifique a caixa de entrada e o spam.');
        return;
      }

      if (isRegister) {
        if (!firstName.trim() || !lastName.trim()) {
          setErrorMsg('Indique o seu nome e sobrenome.');
          return;
        }
        if (password.length < 8) {
          setErrorMsg('A palavra-passe precisa de pelo menos 8 caracteres.');
          return;
        }
        await signUp(email.trim(), password, `${firstName.trim()} ${lastName.trim()}`);
        const authUser = await signIn(email.trim(), password);
        routeAccordingToRole(authUser.role);
        return;
      }

      if (!email.trim() || !password) {
        setErrorMsg('Indique o e-mail e a palavra-passe.');
        return;
      }
      const authUser = await signIn(email.trim(), password);
      routeAccordingToRole(authUser.role);
    } catch (error: any) {
      const message = String(error?.message || '');
      if (/invalid login|invalid credentials|credenciais/i.test(message)) {
        setErrorMsg('E-mail ou palavra-passe incorretos. Se não se lembrar da palavra-passe, use a opção de recuperação.');
      } else if (/already registered|already exists|já existe/i.test(message)) {
        setErrorMsg('Já existe uma conta com este e-mail. Entre em vez de criar uma nova.');
      } else if (/fetch|network|networkerror/i.test(message)) {
        setErrorMsg('Sem ligação ao servidor. Verifique a internet e tente novamente.');
      } else {
        setErrorMsg(message || 'Não foi possível concluir o pedido. Tente novamente.');
      }
    } finally {
      setLoading(false);
    }
  };

  const routeAccordingToRole = (role: UserRole) => {
    // Se o utilizador foi interrompido a caminho de uma página, retoma-a.
    const returnTo = consumeReturnTo();
    if (returnTo) {
      window.history.pushState({}, '', returnTo);
      window.dispatchEvent(new PopStateEvent('popstate'));
      return;
    }
    if (role === 'ALUNO') setCurrentPage('student-dashboard');
    else if (role === 'PROFESSOR') setCurrentPage('instructor-dashboard');
    else if (role === 'ADMIN') setCurrentPage('admin-dashboard');
  };

  const switchMode = (next: 'signin' | 'signup' | 'recover') => {
    setMode(next);
    setErrorMsg('');
    setNotice('');
  };

  return (
    <div id="login-panel-root" className="min-h-[calc(100dvh-64px)] bg-cream-200 pb-16 pt-24">
      <div className="mx-auto grid max-w-5xl gap-10 px-4 sm:px-6 lg:grid-cols-[minmax(0,26rem)_1fr] lg:gap-16 lg:px-8">
        {/* Formulário */}
        <section aria-labelledby="auth-title">
          <button
            type="button"
            onClick={() => setCurrentPage('home')}
            className="mb-6 inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-body/80 hover:text-ink-900"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Voltar ao site
          </button>

          <div className="rounded-2xl border border-border bg-white p-6 shadow-sm sm:p-8">
            <img
              src="/brand/multiplus-emblem.png"
              alt=""
              aria-hidden="true"
              width={56}
              height={56}
              className="h-14 w-14 object-contain"
            />

            <h1 id="auth-title" className="mt-6 font-serif text-2xl font-semibold leading-tight text-ink-900">
              {isRecover ? 'Recuperar acesso' : isRegister ? 'Criar conta de estudante' : 'Entrar na plataforma'}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-body/80">
              {isRecover
                ? 'Indique o e-mail com que se registou. Enviamos um link para definir uma nova palavra-passe.'
                : isRegister
                  ? 'Para alunos já admitidos. Se ainda não fez a candidatura, comece por aí.'
                  : 'Use as credenciais que a secretaria académica lhe enviou.'}
            </p>

            {errorMsg && (
              <div role="alert" className="mt-5 rounded-xl border border-danger-700/25 bg-danger-soft px-4 py-3 text-sm text-danger-700">
                {errorMsg}
              </div>
            )}
            {notice && (
              <div role="status" aria-live="polite" className="mt-5 rounded-xl border border-success/25 bg-success-soft px-4 py-3 text-sm text-[#14532D]">
                {notice}
              </div>
            )}

            <form onSubmit={handleAuth} className="mt-6 space-y-4" noValidate>
              {isRegister && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field
                    label="Nome"
                    name="given-name"
                    autoComplete="given-name"
                    required
                    value={firstName}
                    onChange={(event) => setFirstName(event.target.value)}
                    placeholder="António…"
                  />
                  <Field
                    label="Sobrenome"
                    name="family-name"
                    autoComplete="family-name"
                    required
                    value={lastName}
                    onChange={(event) => setLastName(event.target.value)}
                    placeholder="Carvalho…"
                  />
                </div>
              )}

              <Field
                label="E-mail"
                type="email"
                name="email"
                autoComplete="email"
                inputMode="email"
                spellCheck={false}
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="nome@gabinete.ao…"
              />

              {!isRecover && (
                <div>
                  <label htmlFor="password" className="mb-1.5 block text-sm font-semibold text-ink-900">
                    Palavra-passe
                    {!isRegister && (
                      <span className="ml-1 text-accent" aria-hidden="true">*</span>
                    )}
                  </label>
                  <div className="relative">
                    <input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      name="password"
                      autoComplete={isRegister ? 'new-password' : 'current-password'}
                      required
                      minLength={isRegister ? 8 : undefined}
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      className="ledger-input pr-12"
                      aria-describedby={isRegister ? 'password-hint' : undefined}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((value) => !value)}
                      aria-label={showPassword ? 'Esconder palavra-passe' : 'Mostrar palavra-passe'}
                      aria-pressed={showPassword}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-lg p-2 text-muted-strong hover:bg-cream-150 hover:text-ink-900"
                    >
                      {showPassword ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
                    </button>
                  </div>
                  {isRegister ? (
                    <p id="password-hint" className="mt-1.5 text-xs text-muted-strong">
                      Pelo menos 8 caracteres. Pode usar letras, números e símbolos.
                    </p>
                  ) : (
                    <div className="mt-2 text-right">
                      <button
                        type="button"
                        onClick={() => switchMode('recover')}
                        className="text-sm font-semibold text-accent underline-offset-4 hover:underline"
                      >
                        Esqueci-me da palavra-passe
                      </button>
                    </div>
                  )}
                </div>
              )}

              <Button type="submit" fullWidth loading={loading} size="lg">
                {isRecover ? (
                  <>
                    <KeyRound size={17} aria-hidden="true" />
                    Enviar link de recuperação
                  </>
                ) : isRegister ? (
                  <>
                    <UserPlus size={17} aria-hidden="true" />
                    Criar conta
                  </>
                ) : (
                  <>
                    <UserCheck size={17} aria-hidden="true" />
                    Entrar
                  </>
                )}
              </Button>
            </form>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-5 text-sm">
              {isRecover ? (
                <button type="button" onClick={() => switchMode('signin')} className="font-semibold text-accent hover:underline">
                  Voltar a entrar
                </button>
              ) : (
                <>
                  <span className="text-body/80">{isRegister ? 'Já tem conta?' : 'Ainda não tem conta?'}</span>
                  <button
                    type="button"
                    onClick={() => switchMode(isRegister ? 'signin' : 'signup')}
                    className="font-semibold text-accent underline-offset-4 hover:underline"
                  >
                    {isRegister ? 'Entrar' : 'Criar conta de estudante'}
                  </button>
                </>
              )}
            </div>
          </div>

          {!isRegister && !isRecover && (
            <p className="mt-4 text-center text-sm text-muted-strong">
              Ainda não é aluno?{' '}
              <button
                type="button"
                onClick={() => setCurrentPage('contact')}
                className="font-semibold text-accent underline-offset-4 hover:underline"
              >
                Fale com a secretaria
              </button>
            </p>
          )}
        </section>

        {/* Contexto */}
        <aside className="hidden flex-col justify-center gap-8 lg:flex" aria-label="O que encontra na plataforma">
          <div>
            <p className="mp-eyebrow">Portal académico</p>
            <h2 className="mt-4 max-w-[20ch] font-serif text-3xl font-semibold leading-tight text-ink-900 text-balance">
              As suas aulas, notas e certificados num só lugar.
            </h2>
          </div>

          <ul className="space-y-5">
            {[
              {
                title: 'Aulas e materiais',
                body: 'Vídeos com anotações, manuais e a agenda da sua turma.',
                icon: <ShieldCheck size={18} aria-hidden="true" />,
              },
              {
                title: 'Notas e progresso',
                body: 'Avaliações corrigidas e o que falta para concluir o módulo.',
                icon: <Mail size={18} aria-hidden="true" />,
              },
              {
                title: 'Certificados verificáveis',
                body: 'Um código único que qualquer empregador pode confirmar online.',
                icon: <KeyRound size={18} aria-hidden="true" />,
              },
            ].map((item) => (
              <li key={item.title} className="flex gap-4 border-t border-border pt-4">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-cream-150 text-accent">
                  {item.icon}
                </span>
                <div>
                  <h3 className="text-base font-semibold text-ink-900">{item.title}</h3>
                  <p className="mt-0.5 text-sm leading-relaxed text-body/80">{item.body}</p>
                </div>
              </li>
            ))}
          </ul>

          <p className="rounded-xl border border-border bg-white px-4 py-3 text-sm leading-relaxed text-body/80">
            Problemas a entrar? A secretaria responde em{' '}
            <a href={`mailto:${ACADEMY_EMAIL}`} className="font-semibold text-ink-900 underline decoration-accent underline-offset-4">
              {ACADEMY_EMAIL}
            </a>
            .
          </p>
        </aside>
      </div>
    </div>
  );
}
