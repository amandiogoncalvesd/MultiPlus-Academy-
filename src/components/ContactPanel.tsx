import { FormEvent, useState } from 'react';
import { PageId } from '../types';
import { CheckCircle2, Mail, MapPin, MessageCircle, Phone, Send } from 'lucide-react';
import {
  ACADEMY_EMAIL,
  ACADEMY_PHONE,
  ACADEMY_WHATSAPP,
  buildContactEmail,
} from '../services/supabase/applicationService';
import { supabase } from '../lib/supabase/client';
import { Button, Field, TextAreaField } from './ui/Primitives';

interface ContactPanelProps {
  setCurrentPage: (page: PageId) => void;
}

const SUBJECTS = [
  { value: 'Geral', label: 'Informações sobre programas' },
  { value: 'Inscricao', label: 'Candidatura e matrícula' },
  { value: 'InCompany', label: 'Formação para empresas' },
  { value: 'Formação', label: 'Candidatura a docência' },
];

export default function ContactPanel(_props: ContactPanelProps) {
  const [form, setForm] = useState({ name: '', email: '', phone: '', subject: SUBJECTS[0].value, message: '' });
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'fallback'>('idle');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const next: Record<string, string> = {};
    if (form.name.trim().length < 3) next.name = 'Indique o seu nome.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) next.email = 'E-mail inválido. Ex.: nome@exemplo.ao';
    if (form.message.trim().length < 12) next.message = 'Escreva pelo menos uma frase para podermos responder.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!validate()) return;
    setStatus('sending');

    const subjectLabel = SUBJECTS.find((item) => item.value === form.subject)?.label ?? form.subject;
    try {
      const { error } = await supabase.functions.invoke('notify-application', {
        body: {
          kind: 'contact',
          payload: {
            name: form.name,
            email: form.email,
            phone: form.phone,
            subject: subjectLabel,
            message: form.message,
          },
        },
      });
      if (error) throw error;
      setStatus('sent');
      setForm({ name: '', email: '', phone: '', subject: SUBJECTS[0].value, message: '' });
    } catch {
      // Sem serviço de e-mail disponível: prepara a mensagem no cliente do visitante
      // e diz-lhe exatamente o que fazer, em vez de fingir que enviou.
      const { url } = buildContactEmail({
        name: form.name,
        email: form.email,
        phone: form.phone,
        subject: subjectLabel,
        message: form.message,
      });
      window.location.href = url;
      setStatus('fallback');
    }
  };

  return (
    <div id="contact-panel-root" className="bg-cream-200 pb-20">
      <header className="border-b border-border bg-white">
        <div className="mx-auto max-w-6xl px-4 pb-10 pt-24 sm:px-6 lg:px-8 lg:pt-28">
          <p className="mp-eyebrow">Contactos</p>
          <h1 className="mt-4 max-w-[24ch] font-serif text-3xl font-semibold leading-tight text-ink-900 text-balance sm:text-4xl">
            Fale com a secretaria académica.
          </h1>
          <p className="mt-4 max-w-[58ch] text-base leading-relaxed text-body/85">
            Respondemos em até dois dias úteis. Para assuntos urgentes, o WhatsApp é o canal mais
            rápido.
          </p>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1fr_0.75fr] lg:gap-14 lg:px-8">
        {/* Formulário */}
        <section aria-labelledby="contact-form-title">
          <h2 id="contact-form-title" className="font-serif text-xl font-semibold text-ink-900">
            Escrever à secretaria
          </h2>

          {status === 'sent' || status === 'fallback' ? (
            <div role="status" className="mt-5 rounded-2xl border border-success/25 bg-success-soft p-6">
              <div className="flex items-start gap-3">
                <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-success" aria-hidden="true" />
                <div>
                  <h3 className="font-serif text-lg font-semibold text-ink-900">
                    {status === 'sent' ? 'Mensagem enviada' : 'Mensagem preparada no seu e-mail'}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-body/85">
                    {status === 'sent'
                      ? 'A secretaria recebeu a sua mensagem e responde em até dois dias úteis.'
                      : 'Abrimos o seu programa de e-mail com a mensagem preenchida. Envie-a para concluir — se não abrir, contacte-nos por WhatsApp.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => setStatus('idle')}
                    className="mt-4 min-h-10 rounded-lg text-sm font-semibold text-accent underline underline-offset-4 hover:no-underline"
                  >
                    Escrever outra mensagem
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={submit} className="mt-5 space-y-4 rounded-2xl border border-border bg-white p-6 sm:p-7" noValidate>
              <Field
                label="Nome completo"
                name="name"
                autoComplete="name"
                required
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                placeholder="O seu nome…"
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
                  value={form.email}
                  onChange={(event) => setForm({ ...form, email: event.target.value })}
                  placeholder="nome@exemplo.ao…"
                  error={errors.email}
                />
                <Field
                  label="Telefone (opcional)"
                  type="tel"
                  name="tel"
                  autoComplete="tel"
                  inputMode="tel"
                  value={form.phone}
                  onChange={(event) => setForm({ ...form, phone: event.target.value })}
                  placeholder="+244 923 000 000…"
                />
              </div>

              <div>
                <label htmlFor="contact-subject" className="mb-1.5 block text-sm font-semibold text-ink-900">
                  Assunto
                </label>
                <select
                  id="contact-subject"
                  value={form.subject}
                  onChange={(event) => setForm({ ...form, subject: event.target.value })}
                  className="ledger-input"
                >
                  {SUBJECTS.map((subject) => (
                    <option key={subject.value} value={subject.value}>
                      {subject.label}
                    </option>
                  ))}
                </select>
              </div>

              <TextAreaField
                label="Mensagem"
                name="message"
                required
                value={form.message}
                onChange={(event) => setForm({ ...form, message: event.target.value })}
                placeholder="Descreva a sua dúvida ou pedido…"
                error={errors.message}
              />

              <Button type="submit" loading={status === 'sending'} size="lg" fullWidth>
                <Send size={16} aria-hidden="true" />
                Enviar mensagem
              </Button>
              <p className="text-xs leading-relaxed text-muted-strong">
                Usamos os seus dados apenas para responder a este pedido. Ver a política de dados em{' '}
                <a href={`mailto:${ACADEMY_EMAIL}`} className="font-semibold text-ink-900 underline underline-offset-2">
                  {ACADEMY_EMAIL}
                </a>
                .
              </p>
            </form>
          )}
        </section>

        {/* Canais */}
        <aside aria-label="Canais diretos" className="space-y-4">
          <div className="rounded-2xl border border-border bg-white p-6">
            <h2 className="font-serif text-lg font-semibold text-ink-900">Canais diretos</h2>
            <ul className="mt-4 space-y-4">
              <li className="flex items-start gap-3">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-cream-150 text-accent">
                  <Phone size={16} aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-ink-900">Telefone</p>
                  <a href={`tel:${ACADEMY_PHONE}`} className="text-sm text-body/85 hover:text-ink-900 hover:underline">
                    {ACADEMY_PHONE}
                  </a>
                  <p className="text-xs text-muted-strong">Segunda a sexta, 9h–17h</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-cream-150 text-accent">
                  <Mail size={16} aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-ink-900">E-mail</p>
                  <a href={`mailto:${ACADEMY_EMAIL}`} className="break-all text-sm text-body/85 hover:text-ink-900 hover:underline">
                    {ACADEMY_EMAIL}
                  </a>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-cream-150 text-accent">
                  <MapPin size={16} aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-ink-900">Secretaria</p>
                  <p className="text-sm text-body/85">Huambo, Angola</p>
                  <p className="text-xs text-muted-strong">Visitas com marcação prévia</p>
                </div>
              </li>
            </ul>
          </div>

          <a
            href={`https://wa.me/${ACADEMY_WHATSAPP}?text=${encodeURIComponent('Olá, gostaria de falar com a secretaria da MultiPlus Academy.')}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-[#128C4A] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0F7A40]"
          >
            <MessageCircle size={18} aria-hidden="true" />
            Falar por WhatsApp
          </a>

          <div className="rounded-2xl border border-border bg-cream-200 p-5 text-sm leading-relaxed text-body/85">
            <p className="font-semibold text-ink-900">Antes de escrever</p>
            <p className="mt-1">
              A maioria das dúvidas sobre programa, calendário e admissão está respondida na página
              de programas. Se não encontrar, escreva — respondemos sempre.
            </p>
          </div>
        </aside>
      </main>
    </div>
  );
}
