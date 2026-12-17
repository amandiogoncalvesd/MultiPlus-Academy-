import { Badge } from '../ui/Primitives';
import { useAuth } from '../auth/AuthProvider';
import { ChangePasswordCard } from './ChangePasswordCard';
import type { PageId } from '../../types';
import { LogIn } from 'lucide-react';

/**
 * A minha conta.
 *
 * Uma página para todos os papéis: aluno, professor e administração. O que
 * cada um faz aqui é o mesmo — ver quem é e trocar a palavra-passe. Não há
 * três versões desta página, como não há três versões de uma palavra-passe.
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
            <button
              type="button"
              onClick={() => setCurrentPage('login')}
              className="mp-cta-gold mt-6"
            >
              <LogIn size={17} aria-hidden="true" />
              Entrar
            </button>
          </div>
        </div>
      </div>
    );
  }

  const fullName = `${user.firstName} ${user.lastName}`.trim();

  return (
    <div id="account-panel-root" className="min-h-[70vh] bg-cream-200 pb-20">
      <header className="border-b border-border bg-white">
        <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
          <p className="text-2xs font-bold uppercase tracking-[0.18em] text-accent">MultiPlus Academy</p>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-ink-900">A minha conta</h1>
          <p className="mt-2 max-w-[56ch] text-sm leading-relaxed text-body/85">
            Os seus dados de acesso e a palavra-passe que usa para entrar.
          </p>
        </div>
      </header>

      <main className="mx-auto grid max-w-3xl gap-6 px-4 py-10 sm:px-6 lg:px-8">
        <section className="mp-card p-6 sm:p-8" aria-labelledby="account-identity-title">
          <h2 id="account-identity-title" className="font-serif text-xl font-semibold text-ink-900">
            Identidade
          </h2>

          <dl className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-2xs font-bold uppercase tracking-[0.14em] text-muted-strong">Nome</dt>
              <dd className="mt-1 text-base text-ink-900">{fullName || '—'}</dd>
            </div>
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
            {user.phone && (
              <div>
                <dt className="text-2xs font-bold uppercase tracking-[0.14em] text-muted-strong">Telefone</dt>
                <dd className="mt-1 text-base text-ink-900">{user.phone}</dd>
              </div>
            )}
          </dl>

          <p className="mt-6 border-t border-border pt-4 text-xs leading-relaxed text-muted-strong dark:border-ink-750">
            O nome e o e-mail são alterados pela secretaria. Se algum estiver errado, fale com a
            administração.
          </p>
        </section>

        <ChangePasswordCard />
      </main>
    </div>
  );
}
