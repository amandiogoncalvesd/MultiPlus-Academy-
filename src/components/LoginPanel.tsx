/**
 * From Uiverse.io by JohnnyCSilva - https://uiverse.io/JohnnyCSilva/bad-cheetah-74
 * MIT License, Copyright (c) JohnnyCSilva (João Silva)
 *
 * Adaptado ao projeto: classes com prefixo `mp-auth-`, cores e tipografia da
 * casa, e o comportamento ligado à autenticação real (Supabase) em vez de
 * decorativo. Ver `src/index.css` → "Formulário de autenticação".
 */
import { useEffect, useState, FormEvent } from 'react';
import { PageId, UserRole } from '../types';
import { ArrowLeft, Eye, EyeOff, KeyRound, Mail, ShieldCheck, UserCheck, UserPlus } from 'lucide-react';
import { useAuth } from './auth/AuthProvider';
import { describeAuthFailure, slowProgressLabel } from '../lib/utils/authFailure';
import { consumeReturnTo } from './auth/AuthGuard';
import { ACADEMY_EMAIL } from '../services/supabase/applicationService';

interface LoginPanelProps {
  setCurrentPage: (page: PageId) => void;
}

/** Marca do Google, numa única cor: em repouso não compete com a página. */
function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M21.35 11.1H12v2.9h5.35c-.23 1.4-1.64 4.1-5.35 4.1a6.1 6.1 0 0 1 0-12.2c1.75 0 2.93.75 3.6 1.4l2.45-2.36C16.5 3.45 14.45 2.6 12 2.6a9.4 9.4 0 1 0 0 18.8c5.42 0 9-3.8 9-9.16 0-.62-.07-1.1-.15-1.54Z"
      />
    </svg>
  );
}

function AppleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M16.36 12.72c.02 2.4 2.1 3.2 2.13 3.21-.02.05-.33 1.14-1.1 2.26-.67.98-1.36 1.95-2.45 1.97-1.07.02-1.42-.63-2.64-.63-1.23 0-1.61.61-2.62.65-1.05.04-1.86-1.05-2.53-2.03-1.37-2-2.42-5.63-1.01-8.09.7-1.22 1.95-1.99 3.3-2.01 1.03-.02 2 .69 2.64.69.63 0 1.83-.86 3.08-.73.52.02 1.99.21 2.93 1.59-.08.05-1.75 1.02-1.73 3.05M14.3 4.9c.56-.68.94-1.62.84-2.56-.81.03-1.8.54-2.38 1.22-.52.6-.98 1.56-.86 2.48.91.07 1.84-.46 2.4-1.14"
      />
    </svg>
  );
}

export default function LoginPanel({ setCurrentPage }: LoginPanelProps) {
  const { signIn, signUp, resetPassword, signInWithProvider } = useAuth();
  const [mode, setMode] = useState<'signin' | 'signup' | 'recover'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [oauthLoading, setOauthLoading] = useState<'google' | 'apple' | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [canRetry, setCanRetry] = useState(false);

  const isRegister = mode === 'signup';
  const isRecover = mode === 'recover';

  const handleAuth = async (event: FormEvent) => {
    event.preventDefault();
    if (loading) return;

    setErrorMsg('');
    setNotice('');
    setCanRetry(false);

    // Antes de gastar 20 segundos num pedido que não pode sair do dispositivo.
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setErrorMsg('Sem ligação à internet. Ligue-se a uma rede e tente novamente.');
      return;
    }

    // Validação local: erros de formulário resolvem-se aqui, não no servidor.
    if (isRecover && !email.trim()) {
      setErrorMsg('Indique o e-mail da sua conta.');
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
    }
    if (!isRecover && (!email.trim() || !password)) {
      setErrorMsg('Indique o e-mail e a palavra-passe.');
      return;
    }

    setLoading(true);
    setElapsed(0);

    try {
      if (isRecover) {
        await resetPassword(email.trim());
        setNotice(
          'Se existir uma conta com este e-mail, enviámos um link para definir uma nova palavra-passe. Verifique a caixa de entrada e o spam.',
        );
        return;
      }

      if (isRegister) {
        await signUp(email.trim(), password, `${firstName.trim()} ${lastName.trim()}`);
        const authUser = await signIn(email.trim(), password);
        routeAccordingToRole(authUser.role, authUser.mustChangePassword);
        return;
      }

      const authUser = await signIn(email.trim(), password);
      routeAccordingToRole(authUser.role, authUser.mustChangePassword);
    } catch (error: any) {
      const failure = describeAuthFailure(error);
      setErrorMsg(failure.message);
      setCanRetry(failure.retryable);
    } finally {
      setLoading(false);
    }
  };

  // Enquanto o pedido corre, o ecrã conta os segundos: um botão parado não diz
  // se está a trabalhar ou se morreu. Aos 20 s o pedido falha sozinho (o tecto
  // está no cliente Supabase) e a mensagem diz o que se passou.
  useEffect(() => {
    if (!loading) return;
    const startedAt = Date.now();
    const timer = window.setInterval(() => {
      setElapsed(Math.floor((Date.now() - startedAt) / 1000));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [loading]);

  const routeAccordingToRole = (role: UserRole, mustChangePassword = false) => {
    // Palavra-passe padrão por trocar: a conta abre na página onde isso se
    // resolve. Uma sessão que começa com um aviso que ninguém lê é uma sessão
    // que continua com a palavra-passe errada.
    if (mustChangePassword) {
      setCurrentPage('account');
      return;
    }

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

  const handleProvider = async (provider: 'google' | 'apple') => {
    setErrorMsg('');
    setNotice('');
    setOauthLoading(provider);

    try {
      await signInWithProvider(provider);
      // O redireccionamento leva o utilizador daqui; não há nada a fazer depois.
    } catch (error: any) {
      const message = String(error?.message || '');
      setErrorMsg(
        /provider|not enabled|not supported/i.test(message)
          ? 'Esta forma de entrada ainda não está disponível. Use o e-mail e a palavra-passe.'
          : 'Não foi possível abrir a janela de entrada. Tente novamente.',
      );
      setOauthLoading(null);
    }
  };

  const title = isRecover
    ? 'Recuperar acesso'
    : isRegister
      ? 'Criar conta de estudante'
      : 'Entrar na plataforma';

  const intro = isRecover
    ? 'Indique o e-mail com que se registou. Enviamos um link para definir uma nova palavra-passe.'
    : isRegister
      ? 'Para alunos já admitidos. Se ainda não fez a candidatura, comece por aí.'
      : 'Use as credenciais que a secretaria académica lhe enviou.';

  return (
    <div id="login-panel-root" className="min-h-[calc(100dvh-64px)] bg-cream-200 pb-16 pt-24">
      <div className="mx-auto grid max-w-5xl gap-10 px-4 sm:px-6 lg:grid-cols-[minmax(0,30rem)_1fr] lg:gap-16 lg:px-8">
        <section aria-labelledby="auth-title">
          <button
            type="button"
            onClick={() => setCurrentPage('home')}
            className="mb-6 inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-body/80 hover:text-ink-900"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Voltar ao site
          </button>

          <div className="rounded-[20px] border border-border bg-cream-100 shadow-[0_1px_2px_rgba(16,24,39,0.06)]">
            <div className="mp-auth">
              <div className="flex items-center gap-3">
                <img
                  src="/brand/multiplus-emblem.png"
                  alt=""
                  aria-hidden="true"
                  width={44}
                  height={44}
                  className="h-11 w-11 object-contain"
                />
                <div>
                  <h1 id="auth-title" className="text-xl font-semibold leading-tight text-ink-900">
                    {title}
                  </h1>
                  <p className="mt-0.5 text-sm leading-snug text-body/80">{intro}</p>
                </div>
              </div>

              {errorMsg && (
                <div role="alert" className="rounded-xl border border-danger-700/25 bg-danger-soft px-4 py-3 text-sm text-danger-700">
                  {errorMsg}
                </div>
              )}
              {notice && (
                <div role="status" aria-live="polite" className="rounded-xl border border-success/25 bg-success-soft px-4 py-3 text-sm text-[#14532D]">
                  {notice}
                </div>
              )}

              <form onSubmit={handleAuth} className="mp-auth__fields" noValidate>
                {isRegister && (
                  <div className="grid gap-3.5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="given-name" className="mp-auth__label">
                        Nome
                      </label>
                      <div className="mp-auth__box">
                        <input
                          id="given-name"
                          name="given-name"
                          autoComplete="given-name"
                          required
                          value={firstName}
                          onChange={(event) => setFirstName(event.target.value)}
                          placeholder="António…"
                          className="mp-auth__input"
                        />
                      </div>
                    </div>
                    <div>
                      <label htmlFor="family-name" className="mp-auth__label">
                        Sobrenome
                      </label>
                      <div className="mp-auth__box">
                        <input
                          id="family-name"
                          name="family-name"
                          autoComplete="family-name"
                          required
                          value={lastName}
                          onChange={(event) => setLastName(event.target.value)}
                          placeholder="Carvalho…"
                          className="mp-auth__input"
                        />
                      </div>
                    </div>
                  </div>
                )}

                <div>
                  <label htmlFor="email" className="mp-auth__label">
                    E-mail
                  </label>
                  <div className="mp-auth__box">
                    <Mail size={18} className="mp-auth__icon" aria-hidden="true" />
                    <input
                      id="email"
                      type="email"
                      name="email"
                      autoComplete="email"
                      inputMode="email"
                      spellCheck={false}
                      required
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      placeholder="nome@exemplo.ao"
                      className="mp-auth__input"
                    />
                  </div>
                </div>

                {!isRecover && (
                  <div>
                    <label htmlFor="password" className="mp-auth__label">
                      Palavra-passe
                    </label>
                    <div className="mp-auth__box">
                      <KeyRound size={18} className="mp-auth__icon" aria-hidden="true" />
                      <input
                        id="password"
                        type={showPassword ? 'text' : 'password'}
                        name="password"
                        autoComplete={isRegister ? 'new-password' : 'current-password'}
                        required
                        minLength={isRegister ? 8 : undefined}
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        placeholder="••••••••"
                        className="mp-auth__input"
                        aria-describedby={isRegister ? 'password-hint' : undefined}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((value) => !value)}
                        aria-label={showPassword ? 'Esconder palavra-passe' : 'Mostrar palavra-passe'}
                        aria-pressed={showPassword}
                        className="mp-auth__reveal"
                      >
                        {showPassword ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
                      </button>
                    </div>

                    {isRegister ? (
                      <p id="password-hint" className="mt-1.5 text-xs text-muted-strong">
                        Pelo menos 8 caracteres. Pode usar letras, números e símbolos.
                      </p>
                    ) : (
                      <div className="mp-auth__row mt-2.5">
                        <label className="mp-auth__check">
                          <input
                            type="checkbox"
                            checked={remember}
                            onChange={(event) => setRemember(event.target.checked)}
                          />
                          Manter sessão
                        </label>
                        <button
                          type="button"
                          onClick={() => switchMode('recover')}
                          className="mp-auth__link"
                        >
                          Esqueci-me da palavra-passe
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {loading && (
                  <p role="status" aria-live="polite" className="text-xs leading-relaxed text-muted-strong">
                    A ligação está a ser estabelecida… {elapsed > 0 ? `${elapsed} s` : ''}
                    {slowProgressLabel(elapsed) ? ` — ${slowProgressLabel(elapsed)}` : ''}
                  </p>
                )}

                <button
                  type="submit"
                  className="mp-auth__submit"
                  disabled={loading}
                  aria-busy={loading}
                  data-state={loading ? 'loading' : errorMsg ? 'error' : 'idle'}
                >
                  {isRecover ? (
                    <>
                      <KeyRound size={17} aria-hidden="true" />
                      {loading ? 'A enviar…' : 'Enviar link de recuperação'}
                    </>
                  ) : isRegister ? (
                    <>
                      <UserPlus size={17} aria-hidden="true" />
                      {loading ? 'A criar conta…' : 'Criar conta'}
                    </>
                  ) : (
                    <>
                      <UserCheck size={17} aria-hidden="true" />
                      {loading ? `A entrar…${elapsed > 0 ? ` ${elapsed} s` : ''}` : canRetry ? 'Tentar novamente' : 'Entrar'}
                    </>
                  )}
                </button>
              </form>

              {!isRecover && (
                <>
                  <p className="mp-auth__divider">ou</p>

                  <div className="mp-auth__providers">
                    <button
                      type="button"
                      onClick={() => handleProvider('google')}
                      disabled={oauthLoading !== null}
                      className="mp-auth__provider"
                    >
                      <GoogleMark />
                      {oauthLoading === 'google' ? 'A abrir…' : 'Google'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleProvider('apple')}
                      disabled={oauthLoading !== null}
                      className="mp-auth__provider"
                    >
                      <AppleMark />
                      {oauthLoading === 'apple' ? 'A abrir…' : 'Apple'}
                    </button>
                  </div>
                </>
              )}

              <p className="mp-auth__footnote">
                {isRecover ? (
                  <>
                    Lembrou-se?{' '}
                    <button type="button" onClick={() => switchMode('signin')} className="mp-auth__link">
                      Voltar a entrar
                    </button>
                  </>
                ) : isRegister ? (
                  <>
                    Já tem conta?{' '}
                    <button type="button" onClick={() => switchMode('signin')} className="mp-auth__link">
                      Entrar
                    </button>
                  </>
                ) : (
                  <>
                    Ainda não tem conta?{' '}
                    <button type="button" onClick={() => switchMode('signup')} className="mp-auth__link">
                      Criar conta de estudante
                    </button>
                  </>
                )}
              </p>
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

        <aside className="hidden flex-col justify-center gap-8 lg:flex" aria-label="O que encontra na plataforma">
          <div>
            <p className="mp-eyebrow">Portal académico</p>
            <h2 className="mt-4 max-w-[20ch] text-balance text-3xl font-semibold leading-tight text-ink-900">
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
