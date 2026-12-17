import { useState } from 'react';
import { Award, Plus, ShieldCheck } from 'lucide-react';
import CertificateIssueModal from '../certificates/CertificateIssueModal';
import type { AdminCertificate } from './types';

interface Props {
  certificates: AdminCertificate[];
  onRefresh: () => Promise<void> | void;
}

const dateFormatter = new Intl.DateTimeFormat('pt-PT', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

/**
 * Credenciais emitidas.
 *
 * A nota e a data passaram a vir da base. Antes o portal preenchia as faltas com
 * `'92/100'` e `'2026-06-01'`, e o certificado impresso do aluno imprimia essa
 * nota inventada quando não havia nota nenhuma. Quando não há nota, agora diz
 * que não há.
 */
export default function AdminCertificatesPage({ certificates, onRefresh }: Props) {
  const [issue, setIssue] = useState(false);

  return (
    <div className="admin-ledger space-y-6 text-left">
      <section className="ledger-panel flex flex-col gap-4 p-6 sm:flex-row sm:items-end sm:justify-between sm:p-8">
        <div>
          <p className="ledger-eyebrow">Credenciais verificáveis</p>
          <h1 className="mt-3 font-serif text-2xl font-semibold text-ink-900 dark:text-white">
            Certificados
          </h1>
          <p className="mt-2 text-sm text-muted-strong">
            Emissão registada, ficheiro privado e validação por código público.
          </p>
        </div>
        <button
          onClick={() => setIssue(true)}
          className="ledger-primary inline-flex items-center justify-center gap-2"
        >
          <Plus size={16} aria-hidden="true" />
          Emitir certificado
        </button>
      </section>

      <section className="ledger-panel overflow-hidden">
        <ul className="divide-y divide-cream-250 dark:divide-ink-750">
          {certificates.map((certificate) => (
            <li key={certificate.id} className="flex gap-4 p-5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cream-150 text-accent dark:bg-ink-800 dark:text-gold-400">
                <Award size={19} aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="text-sm font-bold text-ink-900 dark:text-white">
                  {certificate.recipientName}
                </h2>
                <p className="mt-1 text-xs text-muted-strong">{certificate.courseName}</p>
                <p className="mt-2 font-mono text-xs text-accent dark:text-gold-400">
                  {certificate.verificationCode}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-1 font-mono text-2xs font-bold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                  <ShieldCheck size={12} aria-hidden="true" />
                  Válido
                </span>
                <p className="mt-2 font-mono text-2xs text-muted-strong">
                  {dateFormatter.format(new Date(certificate.issuedAt))}
                </p>
                <p className="mt-0.5 font-mono text-2xs text-muted-strong">
                  {certificate.finalGrade === null
                    ? 'Sem nota registada'
                    : `Nota registada ${certificate.finalGrade}`}
                </p>
              </div>
            </li>
          ))}
          {!certificates.length && (
            <li className="flex flex-col items-center gap-3 p-12 text-center">
              <Award className="text-accent dark:text-gold-400" size={22} aria-hidden="true" />
              <p className="text-sm text-muted-strong">
                Nenhum certificado emitido. Um aluno termina o curso e a credencial nasce aqui.
              </p>
            </li>
          )}
        </ul>
      </section>

      {issue && (
        <CertificateIssueModal
          onClose={() => setIssue(false)}
          onSave={async () => {
            setIssue(false);
            await onRefresh();
          }}
        />
      )}
    </div>
  );
}
