import { useState, type FormEvent } from 'react';
import { KeyRound, ShieldCheck } from 'lucide-react';
import { Button, Field } from '../ui/Primitives';
import { useToast } from '../ui/Toast';
import { authService } from '../../services/supabase/authService';

/**
 * Mudança de palavra-passe, pelo método clássico:
 * palavra-passe actual → nova → confirmação.
 *
 * Porque é que a actual é pedida: quem se senta num portátil aberto não deve
 * poder trocar a palavra-passe e ficar com a conta. Pedir a actual é a única
 * prova de que quem está ali é o dono.
 *
 * As regras de validação são locais e dão a mensagem no campo, não num alerta
 * no fim da página — o erro pertence ao sítio onde se escreveu.
 */

const MIN_LENGTH = 8;

type FieldErrors = Partial<Record<'current' | 'next' | 'confirm', string>>;

export function ChangePasswordCard() {
  const toast = useToast();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const validate = (): FieldErrors => {
    const found: FieldErrors = {};

    if (!current) found.current = 'Escreva a palavra-passe actual.';
    if (!next) {
      found.next = 'Escolha uma palavra-passe nova.';
    } else if (next.length < MIN_LENGTH) {
      found.next = `A nova palavra-passe precisa de ${MIN_LENGTH} caracteres, pelo menos.`;
    } else if (next === current) {
      found.next = 'A palavra-passe nova tem de ser diferente da actual.';
    }

    if (!confirm) {
      found.confirm = 'Repita a palavra-passe nova.';
    } else if (confirm !== next) {
      found.confirm = 'As duas palavras-passe novas não são iguais.';
    }

    return found;
  };

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);

    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setBusy(true);
    try {
      await authService.changePassword(current, next);
      setCurrent('');
      setNext('');
      setConfirm('');
      toast.success('Palavra-passe alterada. Use a nova na próxima entrada.');
    } catch (error) {
      // A mensagem do serviço distingue "actual errada" de falha de rede: o
      // utilizador precisa de saber qual das duas é para agir.
      const message = error instanceof Error ? error.message : 'Não foi possível alterar a palavra-passe.';
      if (message.includes('actual')) setErrors({ current: message });
      else setFormError(message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mp-card p-6 sm:p-8" aria-labelledby="change-password-title">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cream-150 text-accent">
          <KeyRound size={18} aria-hidden="true" />
        </span>
        <div>
          <h2 id="change-password-title" className="font-serif text-xl font-semibold text-ink-900">
            Palavra-passe
          </h2>
          <p className="mt-1 max-w-[58ch] text-sm leading-relaxed text-body/85">
            A palavra-passe foi-lhe entregue pela secretaria. Aqui troca-a por uma que só você saiba.
          </p>
        </div>
      </div>

      <form onSubmit={onSubmit} className="mt-6 grid gap-4" noValidate>
        <Field
          label="Palavra-passe actual"
          type="password"
          autoComplete="current-password"
          value={current}
          onChange={(event) => setCurrent(event.target.value)}
          error={errors.current}
          disabled={busy}
          required
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Nova palavra-passe"
            type="password"
            autoComplete="new-password"
            value={next}
            onChange={(event) => setNext(event.target.value)}
            hint={`Pelo menos ${MIN_LENGTH} caracteres.`}
            error={errors.next}
            disabled={busy}
            required
          />
          <Field
            label="Repetir a nova"
            type="password"
            autoComplete="new-password"
            value={confirm}
            onChange={(event) => setConfirm(event.target.value)}
            error={errors.confirm}
            disabled={busy}
            required
          />
        </div>

        {formError && (
          <p role="alert" className="rounded-lg border border-danger-700/25 bg-danger-soft px-3 py-2 text-sm text-danger-700">
            {formError}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" variant="primary" loading={busy}>
            <ShieldCheck size={17} aria-hidden="true" />
            {busy ? 'A guardar…' : 'Alterar palavra-passe'}
          </Button>
          <p className="text-xs text-muted-strong">
            Depois de mudar, a sessão mantém-se aberta neste dispositivo.
          </p>
        </div>
      </form>
    </section>
  );
}

export default ChangePasswordCard;
