import { Badge } from '../ui/Primitives';
import { useAuth } from '../auth/AuthProvider';
import { ChangePasswordCard } from './ChangePasswordCard';
import { ProfileCard } from './ProfileCard';
import { ShieldAlert } from 'lucide-react';

/**
 * A minha conta.
 *
 * Um ecrã para todos os papéis: aluno, professor e administração. O que cada um
 * faz aqui é o mesmo — ver quem é, editar o seu perfil e trocar a palavra-passe.
 * Não há três versões.
 *
 * Vive **dentro** do painel, no separador «A minha conta»: o título é o da barra
 * de cima e as margens são as do painel. Antes abria como página do site, com o
 * cabeçalho e o rodapé de marketing à volta, e o director da academia perguntou
 * — com razão — porque é que a conta estava fora do portal.
 */

const ROLE_LABEL: Record<string, string> = {
  ALUNO: 'Aluno',
  PROFESSOR: 'Professor',
  ADMIN: 'Administração',
};

export default function AccountPanel() {
  const { user } = useAuth();
  if (!user) return null;

  return (
      <div id="account-panel-root" className="mx-auto grid max-w-3xl gap-6">
        <p className="max-w-[56ch] text-sm leading-relaxed text-body/85">
          Os seus dados, o seu perfil e a palavra-passe que usa para entrar.
        </p>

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
      </div>
  );
}
