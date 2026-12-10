import { useEffect, useState } from 'react';
import { Save, UserRound } from 'lucide-react';
import { User } from '../../types';
import AvatarUpload from '../AvatarUpload';
import { supabase } from '../../lib/supabase/client';
import { userService } from '../../services/supabase/userService';
import { useToast } from '../ui/Toast';
import { Field } from '../ui/Primitives';

interface StudentProfilePageProps {
  user: User | null;
  onUpdated: (updates: Partial<User>) => void;
}

export default function StudentProfilePage({ user, onUpdated }: StudentProfilePageProps) {
  const toast = useToast();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [bio, setBio] = useState('');
  const [inAppNotifications, setInAppNotifications] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    setName(`${user.firstName} ${user.lastName}`.trim());
    setPhone(user.phone || '');
    userService
      .getUserProfile(user.id)
      .then((profile) => setBio(profile?.biografia || ''))
      .catch(() => undefined);
    supabase
      .from('users')
      .select('notification_preferences')
      .eq('id', user.id)
      .maybeSingle()
      .then(({ data }) => setInAppNotifications(data?.notification_preferences?.in_app !== false));
  }, [user]);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    if (!user?.id) return;
    if (name.trim().length < 3) {
      setError('Indique o nome completo, como consta no BI.');
      return;
    }
    setSaving(true);
    try {
      const { error: updateError } = await supabase
        .from('users')
        .update({
          nome_completo: name.trim(),
          telefone: phone.trim() || null,
          notification_preferences: { in_app: inAppNotifications, email_certificates: false },
        })
        .eq('id', user.id);
      if (updateError) throw updateError;

      await userService.updateUserProfile(user.id, { biografia: bio.trim() || undefined });
      const [firstName, ...lastName] = name.trim().split(/\s+/);
      onUpdated({ firstName, lastName: lastName.join(' '), phone });
      toast.success('Perfil atualizado.');
    } catch (err: any) {
      const message = err?.message || 'Não foi possível guardar o perfil. Tente novamente.';
      setError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  if (!user) return null;

  return (
    <div className="mx-auto max-w-3xl space-y-6 text-left">
      <section className="ledger-panel p-5 sm:p-7">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <AvatarUpload
            userId={user.id}
            currentAvatarUrl={user.avatarUrl}
            userName={name}
            size="xl"
            onAvatarUpdated={(avatarUrl) => onUpdated({ avatarUrl })}
          />
          <div className="min-w-0">
            <p className="ledger-eyebrow">Conta</p>
            <h1 className="mt-1 truncate font-serif text-2xl font-semibold text-ink-900 dark:text-cream-100">
              {name || 'Aluno'}
            </h1>
            <p className="mt-1 truncate text-sm text-muted-strong">{user.email}</p>
            <p className="mt-2 text-2xs text-muted-strong">
              Só a secretaria académica pode alterar o e-mail associado à conta.
            </p>
          </div>
        </div>
      </section>

      <form onSubmit={save} className="ledger-panel p-5 sm:p-7" noValidate>
        <div className="flex gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent/10 text-accent dark:text-gold-400" aria-hidden="true">
            <UserRound size={19} />
          </span>
          <div>
            <h2 className="font-serif text-xl font-semibold text-ink-900 dark:text-cream-100">Dados do perfil</h2>
            <p className="mt-1 text-sm text-muted-strong">
              Mantenha o contacto atualizado: é por aqui que a secretaria e os professores o encontram.
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Field label="Nome completo">
              <input
                required
                name="name"
                autoComplete="name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                aria-invalid={Boolean(error)}
                className="ledger-input mt-1.5"
              />
            </Field>
          </div>

          <Field label="Telefone">
            <input
              name="tel"
              autoComplete="tel"
              inputMode="tel"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="+244 9xx xxx xxx"
              className="ledger-input mt-1.5"
            />
          </Field>

          <Field label="E-mail">
            <input
              disabled
              value={user.email}
              className="ledger-input mt-1.5 cursor-not-allowed bg-cream-150 text-muted-strong dark:bg-ink-950"
            />
          </Field>

          <div className="sm:col-span-2">
            <Field label="Objetivos ou biografia">
              <textarea
                rows={4}
                value={bio}
                onChange={(event) => setBio(event.target.value)}
                placeholder="Ex.: advogada em início de carreira, a preparar contratos em inglês."
                className="ledger-input mt-1.5 min-h-28 resize-y"
              />
            </Field>
          </div>

          <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-cream-250 bg-cream-150 p-3 dark:border-ink-750 dark:bg-ink-950 sm:col-span-2">
            <input
              type="checkbox"
              checked={inAppNotifications}
              onChange={(event) => setInAppNotifications(event.target.checked)}
              className="h-5 w-5 accent-accent"
            />
            <span className="text-sm text-ink-900 dark:text-cream-100">
              Receber avisos dentro da plataforma (aulas, tarefas e certificados)
            </span>
          </label>
        </div>

        {error && (
          <p role="alert" className="mt-5 rounded-lg border border-danger-700/30 bg-danger-700/5 px-3 py-2 text-sm text-danger-700">
            {error}
          </p>
        )}

        <div className="mt-6 flex justify-end">
          <button type="submit" disabled={saving} className="ledger-primary inline-flex min-h-11 items-center gap-2 px-5 disabled:opacity-60">
            <Save size={16} aria-hidden="true" />
            {saving ? 'A guardar…' : 'Guardar perfil'}
          </button>
        </div>
      </form>
    </div>
  );
}
