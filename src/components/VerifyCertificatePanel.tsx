import { useEffect, useRef, useState, FormEvent } from 'react';
import { PageId } from '../types';
import { ArrowLeft, Award, ShieldAlert, ShieldCheck } from 'lucide-react';
import { academicService } from '../services/supabase/academicService';
import { ACADEMY_EMAIL } from '../services/supabase/applicationService';
import { Button, Field } from './ui/Primitives';
import { Spinner } from './ui/States';

interface VerifyCertificatePanelProps {
  setCurrentPage: (page: PageId) => void;
  verificationCode?: string;
  setVerificationCode: (code: string) => void;
}

type VerifyState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'found'; data: any }
  | { status: 'not-found' }
  | { status: 'error' };

const formatDate = (value?: string) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('pt-AO', { day: '2-digit', month: 'long', year: 'numeric' }).format(date);
};

export default function VerifyCertificatePanel({
  setCurrentPage,
  verificationCode,
  setVerificationCode,
}: VerifyCertificatePanelProps) {
  const [code, setCode] = useState(verificationCode || '');
  const [state, setState] = useState<VerifyState>({ status: 'idle' });
  const resultRef = useRef<HTMLDivElement>(null);

  const verify = async (rawCode: string) => {
    const value = rawCode.trim().toUpperCase();
    if (!value) return;
    setState({ status: 'loading' });
    try {
      const match = await academicService.verifyCertificate(value);
      if (match) {
        setState({
          status: 'found',
          data: {
            certificateNumber: match.codigo_validacao,
            courseName: match.course?.title || match.course?.titulo || 'Programa MultiPlus Academy',
            recipientName: match.student?.nome_completo || '—',
            issuedAt: match.emitido_em,
            finalGrade: match.final_grade,
            institution: 'MultiPlus Academy — Huambo, Angola',
            pdfUrl: match.certificate_pdf_url,
          },
        });
      } else {
        setState({ status: 'not-found' });
      }
    } catch {
      setState({ status: 'error' });
    } finally {
      setVerificationCode(value);
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    verify(code);
  };

  useEffect(() => {
    if (verificationCode) {
      setCode(verificationCode);
      verify(verificationCode);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [verificationCode]);

  useEffect(() => {
    if (state.status !== 'idle' && state.status !== 'loading') {
      resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [state.status]);

  return (
    <div id="verify-certificate-root" className="min-h-[calc(100dvh-64px)] bg-cream-200 pb-20 pt-24">
      <div className="mx-auto max-w-2xl px-4 sm:px-6">
        <button
          type="button"
          onClick={() => setCurrentPage('home')}
          className="mb-8 inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-body/80 hover:text-ink-900"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Voltar ao site
        </button>

        <div className="rounded-2xl border border-border bg-white p-6 shadow-sm sm:p-9">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-cream-150 text-accent">
            <Award size={24} aria-hidden="true" />
          </span>
          <h1 className="mt-5 font-serif text-3xl font-semibold leading-tight text-ink-900">
            Verificar certificado
          </h1>
          <p className="mt-3 max-w-[52ch] text-base leading-relaxed text-body/85">
            O código impresso no certificado confirma quem o recebeu, em que programa e em que data.
            Não é necessário criar conta.
          </p>

          <form onSubmit={submit} className="mt-7 space-y-4">
            <Field
              label="Código do certificado"
              name="code"
              autoComplete="off"
              spellCheck={false}
              required
              value={code}
              onChange={(event) => setCode(event.target.value)}
              placeholder="MPA-2026-001…"
              hint="Está no canto inferior do certificado, no formato MPA-ANO-NÚMERO."
              className="font-mono tracking-wide"
            />
            <Button type="submit" size="lg" loading={state.status === 'loading'} fullWidth>
              <ShieldCheck size={17} aria-hidden="true" />
              Verificar autenticidade
            </Button>
          </form>

          <div ref={resultRef}>
            {state.status === 'loading' && (
              <p className="mt-6 flex items-center justify-center gap-2 text-sm text-muted-strong">
                <Spinner /> A consultar o registo…
              </p>
            )}

            {state.status === 'found' && (
              <div role="status" className="mt-7 overflow-hidden rounded-2xl border border-success/30">
                <div className="flex items-center gap-2.5 bg-success-soft px-5 py-3.5 text-[#14532D]">
                  <ShieldCheck size={18} aria-hidden="true" />
                  <p className="text-sm font-semibold">Certificado autêntico</p>
                </div>
                <dl className="divide-y divide-border px-5">
                  <div className="grid grid-cols-[minmax(0,8rem)_1fr] gap-3 py-3">
                    <dt className="text-sm text-muted-strong">Titular</dt>
                    <dd className="text-sm font-semibold text-ink-900">{state.data.recipientName}</dd>
                  </div>
                  <div className="grid grid-cols-[minmax(0,8rem)_1fr] gap-3 py-3">
                    <dt className="text-sm text-muted-strong">Programa</dt>
                    <dd className="text-sm font-semibold text-ink-900">{state.data.courseName}</dd>
                  </div>
                  <div className="grid grid-cols-[minmax(0,8rem)_1fr] gap-3 py-3">
                    <dt className="text-sm text-muted-strong">Emitido em</dt>
                    <dd className="text-sm font-semibold text-ink-900 tabular">{formatDate(state.data.issuedAt)}</dd>
                  </div>
                  <div className="grid grid-cols-[minmax(0,8rem)_1fr] gap-3 py-3">
                    <dt className="text-sm text-muted-strong">Código</dt>
                    <dd className="break-all font-mono text-sm font-semibold text-ink-900">
                      {state.data.certificateNumber}
                    </dd>
                  </div>
                  <div className="grid grid-cols-[minmax(0,8rem)_1fr] gap-3 py-3">
                    <dt className="text-sm text-muted-strong">Instituição</dt>
                    <dd className="text-sm font-semibold text-ink-900">{state.data.institution}</dd>
                  </div>
                </dl>
              </div>
            )}

            {state.status === 'not-found' && (
              <div role="status" className="mt-7 rounded-2xl border border-warning/30 bg-warning-soft p-5">
                <p className="flex items-center gap-2 text-sm font-semibold text-[#7C2D12]">
                  <ShieldAlert size={17} aria-hidden="true" />
                  Nenhum certificado com este código
                </p>
                <p className="mt-2 text-sm leading-relaxed text-body/85">
                  Confirme o código no documento — letras e números, sem espaços. Se o problema
                  persistir, escreva para a secretaria com uma fotografia do certificado.
                </p>
                <a
                  href={`mailto:${ACADEMY_EMAIL}?subject=${encodeURIComponent('Verificação de certificado')}`}
                  className="mt-3 inline-flex min-h-10 items-center text-sm font-semibold text-ink-900 underline decoration-accent decoration-2 underline-offset-4"
                >
                  Contactar a secretaria
                </a>
              </div>
            )}

            {state.status === 'error' && (
              <div role="alert" className="mt-7 rounded-2xl border border-danger-700/25 bg-danger-soft p-5">
                <p className="text-sm font-semibold text-danger-700">Não foi possível consultar o registo</p>
                <p className="mt-1.5 text-sm leading-relaxed text-body/85">
                  A ligação ao servidor falhou. Tente novamente dentro de momentos.
                </p>
                <button
                  type="button"
                  onClick={() => verify(code)}
                  className="mt-3 min-h-10 text-sm font-semibold text-ink-900 underline underline-offset-4"
                >
                  Tentar novamente
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
