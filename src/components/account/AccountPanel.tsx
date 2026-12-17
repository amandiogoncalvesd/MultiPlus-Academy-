import { Badge } from '../ui/Primitives';
import { useAuth } from '../auth/AuthProvider';
import { ChangePasswordCard } from './ChangePasswordCard';
import { ProfileCard } from './ProfileCard';
import type { PageId } from '../../types';
import { LogIn, ShieldAlert } from 'lucide-react';

/**
 * A minha conta.
 *
 * Uma página para todos os papéis: aluno, professor e administração. O que
 * cada um faz aqui é o mesmo — ver quem é, editar o seu perfil e trocar a
 * palavra-passe. Não há três versões desta página.
 */

const ROLE_LABEL: Record<string, string> = {
  ALUNO: 'Aluno',
  PROFESSOR: 'Professor',
  ADMIN: 'Administração',
};

interface AccountPanelProps {
  setCurrentPage: (page: PageId) => void;
}

export default function AccountPanel({ setCurrentPage }: AccountPanelProps) {
  const { user } = useAuth();

  if (!user) {
    return (
      <div id="account-panel-root" className="min-h-[70vh] bg-cream-200 pb-20">
        <div className="mx-auto max-w-3xl px-4 pt-28 sm:px-6 lg:px-8">
          <div className="mp-card p-8 text-center">
            <h1 className="font-serif text-2xl font-semibold text-ink-900">A minha conta</h1>
            <p className="mx-auto mt-2 max-w-[46ch] text-sm leading-relaxed text-body/85">
              Esta página é privada. Entre com a sua conta para ver os dados e trocar a palavra-passe.
            </p>
            <button type="button" onClick={() => setCurrentPage('login')} className="mp-cta-gold mt-6">
              <LogIn size={17} aria-hidden="true" />
              Entrar
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div id="account-panel-root" className="min-h-[70vh] bg-cream-200 pb-20">
      <header className="border-b border-border bg-white">
        <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
          <p className="text-2xs font-bold uppercase tracking-[0.18em] text-accent">MultiPlus Academy</p>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-ink-900">A minha conta</h1>
          <p className="mt-2 max-w-[56ch] text-sm leading-relaxed text-body/85">
            Os seus dados, o seu perfil e a palavra-passe que usa para entrar.
          </p>
        </div>
      </header>

      <main className="mx-auto grid max-w-3xl gap-6 px-4 py-10 sm:px-6 lg:px-8">
        {/* Quem entrou com a palavra-passe padrão vê isto antes de mais nada.
            É um aviso, não uma prisão: a página continua utilizável. */}
        {user.mustChangePassword && (
          <div
            role="status"
            className="flex items-start gap-3 rounded-xl border border-warning/40 bg-warning-soft px-4 py-3 text-sm text-[#7C2D12]"
          >
            <ShieldAlert size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
            <p className="leading-relaxed">
              Está a usar a palavra-passe padrão. <strong>Defina uma nova</strong> no cartão abaixo
              — enquanto não o fizer, quem souber a padrão entra na sua conta.
            </p>
          </div>
        )}

        <ProfileCard />

        <section className="mp-card p-6 sm:p-8" aria-labelledby="account-identity-title">
          <h2 id="account-identity-title" className="font-serif text-xl font-semibold text-ink-900">
            Conta
          </h2>

          <dl className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-2xs font-bold uppercase tracking-[0.14em] text-muted-strong">E-mail</dt>
              <dd className="mt-1 break-all text-base text-ink-900">{user.email || '—'}</dd>
            </div>
            <div>
              <dt className="text-2xs font-bold uppercase tracking-[0.14em] text-muted-strong">Papel</dt>
              <dd className="mt-1">
                <Badge tone="gold">{ROLE_LABEL[user.role] ?? user.role}</Badge>
              </dd>
            </div>
          </dl>

          <p className="mt-6 border-t border-border pt-4 text-xs leading-relaxed text-muted-strong">
            O e-mail é o da conta e só a secretaria o altera. O papel define o que vê na
            plataforma e também só a secretaria o muda.
          </p>
        </section>

        <ChangePasswordCard />
      </main>
    </div>
  );
}
