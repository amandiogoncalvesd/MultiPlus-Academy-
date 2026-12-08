import { FormEvent, useEffect, useState } from 'react';
import { CheckCircle2, GraduationCap, Mail, MessageCircle } from 'lucide-react';
import { supabase } from '../lib/supabase/client';
import { ACADEMY_EMAIL, ACADEMY_WHATSAPP, buildApplicationEmail } from '../services/supabase/applicationService';
import { Button, Field, Modal } from './ui/Primitives';
import { useToast } from './ui/Toast';

interface ApplicationModalProps {
  open: boolean;
  onClose: () => void;
  courses: Array<{ id: string; titulo?: string; title?: string; duracao?: string; duration?: string }>;
  initialCourseId?: string;
}

const MODALITIES = ['Híbrido (Huambo + online)', 'Apenas online'];

/**
 * Candidatura. A confirmação acontece na própria página.
 * O e-mail é uma opção para quem quer guardar cópia — não é um passo obrigatório.
 */
export default function ApplicationModal({ open, onClose, courses, initialCourseId }: ApplicationModalProps) {
  const toast = useToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [courseId, setCourseId] = useState(initialCourseId ?? '');
  const [modality, setModality] = useState(MODALITIES[0]);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; email?: string; phone?: string }>({});

  useEffect(() => {
    if (!open) return;
    setCourseId((current) => current || initialCourseId || courses[0]?.id || '');
  }, [open, initialCourseId, courses]);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => {
      setSuccess(false);
      setName('');
      setEmail('');
      setPhone('');
      setErrors({});
    }, 250);
    return () => window.clearTimeout(timer);
  }, [open]);

  const validate = () => {
    const next: typeof errors = {};
    if (name.trim().length < 3) next.name = 'Indique o nome completo, como consta no BI.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) next.email = 'Este e-mail não parece válido. Ex.: nome@gabinete.ao';
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 9) next.phone = 'Indique o número com o indicativo. Ex.: +244 923 000 000';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      const { error } = await supabase.from('applications').insert({
        nome_completo: name.trim(),
        email: email.trim().toLowerCase(),
        telefone: phone.trim(),
        course_id: courseId || null,
        modalidade: modality,
        status: 'PENDING',
      });
      if (error) throw error;

      // Aviso à secretaria por Edge Function. A candidatura já está gravada,
      // portanto uma falha aqui não invalida o pedido.
      supabase.functions
        .invoke('notify-application', {
          body: {
            kind: 'application',
            payload: {
              nome_completo: name.trim(),
              email: email.trim().toLowerCase(),
              telefone: phone.trim(),
              course_title: courseTitle,
              modalidade: modality,
              data: new Date().toLocaleString('pt-PT'),
            },
          },
        })
        .catch(() => undefined);

      setSuccess(true);
    } catch (error: any) {
      toast.error(
        error?.message?.includes('fetch')
          ? 'Sem ligação ao servidor. Verifique a internet e tente novamente.'
          : 'Não foi possível registar a candidatura. Tente novamente ou escreva para a secretaria.',
      );
    } finally {
      setLoading(false);
    }
  };

  const selectedCourse = courses.find((course) => course.id === courseId);
  const courseTitle = selectedCourse?.titulo || selectedCourse?.title || 'Programa a confirmar';

  const emailUrl = buildApplicationEmail({
    name: name.trim(),
    email: email.trim(),
    phone: phone.trim(),
    courseTitle,
    modality,
  }).url;

  const whatsappUrl = `https://wa.me/${ACADEMY_WHATSAPP}?text=${encodeURIComponent(
    `Olá. Acabei de me candidatar ao programa ${courseTitle} (${name.trim()}).`,
  )}`;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={success ? 'Candidatura registada' : 'Candidatura à próxima turma'}
      description={
        success
          ? undefined
          : 'Leva menos de um minuto. Não há pagamento nesta fase e a candidatura não obriga a matrícula.'
      }
      eyebrow="Admissão"
      size="md"
      footer={
        success ? (
          <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={onClose}>
              Fechar
            </Button>
            <a href={emailUrl} className="ledger-primary">
              <Mail size={16} aria-hidden="true" />
              Guardar cópia por e-mail
            </a>
          </div>
        ) : undefined
      }
    >
      {success ? (
        <div className="space-y-5">
          <div className="flex items-start gap-3 rounded-xl border border-success/25 bg-success-soft p-4">
            <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-success" aria-hidden="true" />
            <div className="text-sm leading-relaxed text-[#14532D]">
              <p className="font-semibold">Recebemos os dados de {name.trim()}.</p>
              <p className="mt-1">
                Programa: <strong>{courseTitle}</strong> · Modalidade: {modality}.
              </p>
            </div>
          </div>

          <div>
            <h3 className="text-base font-semibold text-ink-900">O que acontece a seguir</h3>
            <ol className="mt-3 space-y-3 text-sm leading-relaxed text-body/90">
              <li className="flex gap-2.5">
                <span className="font-semibold tabular text-accent">1.</span>
                A secretaria recebe a candidatura agora. Respondemos em até dois dias úteis, por
                telefone ou e-mail.
              </li>
              <li className="flex gap-2.5">
                <span className="font-semibold tabular text-accent">2.</span>
                Marcamos a entrevista oral de nivelamento — no Huambo ou por videochamada.
              </li>
              <li className="flex gap-2.5">
                <span className="font-semibold tabular text-accent">3.</span>
                Depois da entrevista recebe a guia de pagamento e o calendário da turma.
              </li>
            </ol>
          </div>

          <div className="rounded-xl bg-cream-200 p-4 text-sm text-body/85">
            <p className="font-semibold text-ink-900">Quer adiantar o processo?</p>
            <p className="mt-1">
              Envie uma mensagem no WhatsApp com o seu nome. Se quiser cópia da candidatura no seu
              e-mail, use o botão abaixo.
            </p>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex min-h-10 items-center gap-2 font-semibold text-ink-900 underline decoration-accent decoration-2 underline-offset-4"
            >
              <MessageCircle size={16} aria-hidden="true" />
              Falar com a secretaria agora
            </a>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <Field
            label="Nome completo"
            name="name"
            autoComplete="name"
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Como consta no BI…"
            error={errors.name}
          />

          <div className="grid gap-4 sm:grid-cols-2">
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
              error={errors.email}
            />
            <Field
              label="Telefone"
              type="tel"
              name="tel"
              autoComplete="tel"
              inputMode="tel"
              required
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="+244 923 000 000…"
              error={errors.phone}
            />
          </div>

          <div>
            <label htmlFor="application-course" className="mb-1.5 block text-sm font-semibold text-ink-900">
              Programa pretendido <span className="text-accent" aria-hidden="true">*</span>
            </label>
            <select
              id="application-course"
              value={courseId}
              onChange={(event) => setCourseId(event.target.value)}
              className="ledger-input"
              required
            >
              {courses.length === 0 && <option value="">Nenhum programa publicado</option>}
              {courses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.titulo || course.title}
                  {course.duracao || course.duration ? ` — ${course.duracao || course.duration}` : ''}
                </option>
              ))}
            </select>
          </div>

          <fieldset>
            <legend className="mb-2 text-sm font-semibold text-ink-900">Modalidade</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {MODALITIES.map((option) => {
                const checked = modality === option;
                return (
                  <label
                    key={option}
                    className={`flex min-h-12 cursor-pointer items-center gap-2.5 rounded-[10px] border px-3.5 text-sm font-medium transition-colors ${
                      checked
                        ? 'border-accent bg-[#FDF7EC] text-ink-900'
                        : 'border-border bg-white text-body hover:border-border-strong'
                    }`}
                  >
                    <input
                      type="radio"
                      name="modality"
                      value={option}
                      checked={checked}
                      onChange={() => setModality(option)}
                      className="h-4 w-4 accent-[#A16207]"
                    />
                    {option}
                  </label>
                );
              })}
            </div>
          </fieldset>

          <p className="text-xs leading-relaxed text-muted-strong">
            Ao enviar, autoriza a MultiPlus Academy a contactá-lo por telefone ou e-mail sobre esta
            candidatura. Os seus dados não são partilhados com terceiros. Para os apagar, escreva
            para{' '}
            <a href={`mailto:${ACADEMY_EMAIL}`} className="font-semibold text-ink-900 underline underline-offset-2">
              {ACADEMY_EMAIL}
            </a>
            .
          </p>

          <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={onClose} disabled={loading}>
              Cancelar
            </Button>
            <Button type="submit" loading={loading} size="lg">
              <GraduationCap size={18} aria-hidden="true" />
              Enviar candidatura
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
