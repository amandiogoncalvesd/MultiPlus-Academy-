import { useState, type FormEvent } from 'react';
import { UserRound } from 'lucide-react';
import AvatarUpload from '../AvatarUpload';
import { Button, Field, TextAreaField } from '../ui/Primitives';
import { useToast } from '../ui/Toast';
import { useAuth } from '../auth/AuthProvider';
import { userService } from '../../services/supabase/userService';
import { supabase } from '../../lib/supabase/client';

/**
 * O perfil do próprio — e de mais ninguém.
 *
 * A regra é institucional: nome, telefone, estado, descrição e fotografia são
 * do dono da conta. Nem a administração os edita por ele; a administração
 * cria a conta e entrega a palavra-passe padrão, e a partir daí a identidade é
 * do utilizador.
 *
 * Fica em `users` o que é identidade (nome, telefone, estado, fotografia) e em
 * `profiles` o que é académico/pessoal (descrição). Duas tabelas, um só botão
 * de guardar: o utilizador não tem de saber onde cada campo mora.
 */

const STATUS_MAX = 80;
const BIO_MAX = 600;

export function ProfileCard() {
  const { user, updateUser } = useAuth();
  const toast = useToast();

  const [name, setName] = useState(`${user?.firstName ?? ''} ${user?.lastName ?? ''}`.trim());
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [statusText, setStatusText] = useState(user?.statusText ?? '');
  const [bio, setBio] = useState('');
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; status?: string; bio?: string }>({});

  // A descrição vive noutra tabela e não vem no utilizador autenticado:
  // carrega-se quando a pessoa abre o formulário, não em cada render.
  const startEditing = async () => {
    setEditing(true);
    if (!user) return;
    try {
      const profile = await userService.getUserProfile(user.id);
      setBio(profile?.biografia ?? '');
    } catch {
      // Sem descrição guardada, o campo fica vazio — não é motivo para bloquear.
    }
  };

  if (!user) return null;

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();

    const trimmedName = name.trim().replace(/\s+/g, ' ');
    const found: typeof errors = {};
    if (trimmedName.length < 3) found.name = 'Escreva o nome completo.';
    if (statusText.length > STATUS_MAX) found.status = `Máximo de ${STATUS_MAX} caracteres.`;
    if (bio.length > BIO_MAX) found.bio = `Máximo de ${BIO_MAX} caracteres.`;
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const [firstName, ...rest] = trimmedName.split(' ');
    const lastName = rest.join(' ');

    setBusy(true);
    try {
      // Um só UPDATE, e só nas colunas que o dono pode mudar. `role` e
      // `status` ficam de fora de propósito: um trigger na base recusa-os
      // de qualquer forma.
      const { error } = await supabase
        .from('users')
        .update({
          nome_completo: trimmedName,
          telefone: phone.trim() || null,
          status_text: statusText.trim() || null,
        })
        .eq('id', user.id);

      if (error) throw error;

      await supabase
        .from('profiles')
        .upsert({ user_id: user.id, biografia: bio.trim() || null }, { onConflict: 'user_id' });

      updateUser({
        firstName,
        lastName,
        phone: phone.trim(),
        statusText: statusText.trim() || undefined,
      });

      setEditing(false);
      toast.success('Perfil actualizado.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Não foi possível guardar o perfil.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mp-card p-6 sm:p-8" aria-labelledby="profile-card-title">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cream-150 text-accent">
          <UserRound size={18} aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="profile-card-title" className="font-serif text-xl font-semibold text-ink-900">
            Perfil
          </h2>
          <p className="mt-1 max-w-[58ch] text-sm leading-relaxed text-body/85">
            Estes dados são só seus. Nem a administração os altera por si.
          </p>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-4">
        <AvatarUpload
          userId={user.id}
          currentAvatarUrl={user.avatarUrl}
          userName={`${user.firstName} ${user.lastName}`.trim()}
          size="lg"
          onAvatarUpdated={(url) => updateUser({ avatarUrl: url })}
        />
        <div className="text-sm text-body/85">
          <p className="font-semibold text-ink-900">Fotografia</p>
          <p className="mt-0.5 text-xs text-muted-strong">JPEG, PNG ou WebP, até 5 MB.</p>
        </div>
      </div>

      {!editing ? (
        <div className="mt-6 grid gap-4 border-t border-border pt-5 sm:grid-cols-2">
          <div>
            <p className="text-2xs font-bold uppercase tracking-[0.14em] text-muted-strong">Nome</p>
            <p className="mt-1 text-base text-ink-900">
              {`${user.firstName} ${user.lastName}`.trim() || '—'}
            </p>
          </div>
          <div>
            <p className="text-2xs font-bold uppercase tracking-[0.14em] text-muted-strong">Telefone</p>
            <p className="mt-1 text-base text-ink-900">{user.phone || '—'}</p>
          </div>
          {user.statusText && (
            <div className="sm:col-span-2">
              <p className="text-2xs font-bold uppercase tracking-[0.14em] text-muted-strong">Estado</p>
              <p className="mt-1 text-base text-ink-900">{user.statusText}</p>
            </div>
          )}

          <div className="sm:col-span-2">
            <Button type="button" variant="secondary" onClick={startEditing}>
              Editar perfil
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="mt-6 grid gap-4 border-t border-border pt-5" noValidate>
          <Field
            label="Nome completo"
            value={name}
            onChange={(event) => setName(event.target.value)}
            error={errors.name}
            autoComplete="name"
            disabled={busy}
            required
          />

          <Field
            label="Telefone"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            autoComplete="tel"
            placeholder="+244 9xx xxx xxx"
            disabled={busy}
          />

          <Field
            label="Estado"
            value={statusText}
            onChange={(event) => setStatusText(event.target.value)}
            hint="Uma frase curta. Aparece no seu perfil."
            error={errors.status}
            maxLength={STATUS_MAX}
            disabled={busy}
          />

          <TextAreaField
            label="Descrição"
            value={bio}
            onChange={(event) => setBio(event.target.value)}
            hint="Quem é, o que estuda, o que procura. Fica no seu perfil."
            error={errors.bio}
            maxLength={BIO_MAX}
            rows={5}
            disabled={busy}
          />

          <div className="flex flex-wrap gap-2">
            <Button type="submit" variant="primary" loading={busy}>
              {busy ? 'A guardar…' : 'Guardar perfil'}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setEditing(false)}
              disabled={busy}
            >
              Cancelar
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}

export default ProfileCard;
