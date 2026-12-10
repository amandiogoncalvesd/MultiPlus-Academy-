import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  Award, 
  Download, 
  ExternalLink, 
  CheckCircle2, 
  QrCode, 
  ShieldCheck,
  AlertCircle,
  Loader2
} from 'lucide-react';
import { User, PageId } from '../../types';
import { academicService } from '../../services/supabase/academicService';
import { supabase } from '../../lib/supabase/client';

interface StudentCertificatesTabProps {
  currentUser: User | null;
  setCurrentPage: (page: PageId) => void;
  setVerificationCode: (code: string) => void;
}

export default function StudentCertificatesTab({ 
  currentUser,
  setCurrentPage,
  setVerificationCode
}: StudentCertificatesTabProps) {
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [exportMessage, setExportMessage] = useState<string | null>(null);
  const [certificates, setCertificates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const studentFull = currentUser ? `${currentUser.firstName} ${currentUser.lastName}` : 'Doutor Aluno';

  useEffect(() => {
    const fetchCertificates = async () => {
      if (!currentUser?.id) {
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const data = await academicService.getStudentCertificates(currentUser.id);
        setCertificates(data || []);
      } catch (err) {
        console.error('Erro ao carregar certificados do aluno:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchCertificates();
  }, [currentUser]);

  const triggerExport = async (id: string, title: string) => {
    setDownloadingId(id);
    setExportMessage(`A preparar o PDF privado de “${title}”…`);
    try {
      const { data, error } = await supabase.functions.invoke('certificate-files?action=download', {
        body: { certificateId: id },
      });
      if (error || data?.error || !data?.url) throw new Error(error?.message || data?.error || 'PDF indisponível.');
      window.open(data.url, '_blank', 'noopener,noreferrer');
      setExportMessage('PDF aberto com link temporário e seguro.');
    } catch (err) {
      console.error('Erro ao descarregar certificado:', err);
      setExportMessage('Não foi possível preparar o PDF. Tente novamente.');
    } finally {
      setDownloadingId(null);
      window.setTimeout(() => setExportMessage(null), 3500);
    }
  };

  const handleVerifyOnPortal = (serial: string) => {
    setVerificationCode(serial);
    setCurrentPage('verify-certificate');
  };

  return (
    <div className="space-y-6 text-left relative">
      <div className="absolute top-[-5%] right-[-5%] w-[40%] h-[40%] bg-gradient-to-br from-gold-600/5 to-transparent rounded-full blur-[100px] pointer-events-none" />
      
      {/* Header Banner */}
      <div className="bg-cream-100 dark:bg-ink-900 p-6 rounded-3xl border border-gray-150 dark:border-ink-800/60 shadow-xs relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(200,155,60,0.04),transparent_60%)] pointer-events-none" />
        <span className="text-xs ledger-eyebrow mb-1">Acreditação Letiva CEFR</span>
        <h3 className="text-xl font-serif font-semibold text-ink-900 dark:text-cream-100 m-0">Meus Certificados Autenticados</h3>
        <p className="text-xs text-muted-strong mt-1">Todos os diplomas emitidos integram códigos de validação seguros interligados ao sistema de exames.</p>
      </div>

      {exportMessage && (
        <p aria-live="polite" className="relative z-10 flex items-center gap-2 rounded-xl border border-warning/30 bg-warning-soft p-4 text-sm font-medium text-warning dark:bg-warning/10">
          <ShieldCheck size={16} aria-hidden="true" />
          <span>{exportMessage}</span>
        </p>
      )}

      {/* Grid of Certificates Card lists */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 relative z-10">
        {loading ? (
          <div className="col-span-2 flex flex-col items-center justify-center gap-3 py-16" aria-busy="true">
            <Loader2 className="h-6 w-6 animate-spin text-accent dark:text-gold-400" aria-hidden="true" />
            <p className="m-0 text-sm text-muted-strong">A carregar certificados…</p>
          </div>
        ) : certificates.length === 0 ? (
          <div className="col-span-2 flex flex-col items-center justify-center rounded-2xl border border-dashed border-cream-250 bg-cream-100 px-6 py-16 text-center dark:border-ink-750 dark:bg-ink-900">
            <Award size={32} className="mb-3 text-accent/50 dark:text-gold-400/50" aria-hidden="true" />
            <h3 className="mb-1 font-serif text-lg font-semibold text-ink-900 dark:text-cream-100">Ainda sem certificados</h3>
            <p className="m-0 max-w-md text-sm leading-relaxed text-muted-strong">
              O certificado aparece aqui, com código de verificação, assim que concluir as aulas e os questionários
              do programa. Pode acompanhar o que falta em <strong className="font-semibold text-ink-900 dark:text-cream-100">Progresso</strong>.
            </p>
          </div>
        ) : (
          certificates.map(cert => {
            const courseTitle = cert.course?.title || 'Curso Académico';
            const serial = cert.codigo_validacao || 'Pendente';
            const rawDate = cert.emitido_em ? new Date(cert.emitido_em).toLocaleDateString('pt-AO') : '---';
            const gradeText = cert.final_grade ? `Nota Final: ${cert.final_grade}` : 'Aprovado';

            return (
              <div
                key={cert.id}
                className="relative flex min-h-[380px] w-full flex-col justify-between overflow-hidden rounded-2xl bg-ink-950 p-6 text-left text-cream-100"
              >
                <div className="absolute -top-10 -right-10 w-32 h-32 bg-gold-600/10 rounded-full blur-xl pointer-events-none" />

                {/* Top row */}
                <div className="flex justify-between items-start border-b border-white/10 pb-4 w-full">
                  <div>
                    <span className="mb-1 block text-2xs font-semibold text-gold-400">
                      MultiPlus Academy · Angola
                    </span>
                    <span className="block text-sm font-medium text-cream-200/85">{gradeText}</span>
                  </div>
                  
                  <div className="flex shrink-0 select-none items-center gap-1 rounded-md bg-gold-400 px-2 py-1 text-2xs font-semibold text-ink-900">
                    <CheckCircle2 size={12} aria-hidden="true" />
                    <span>Emitido</span>
                  </div>
                </div>

                {/* Core certificate name */}
                <div className="py-4 space-y-4 w-full">
                  <div className="space-y-1">
                    <span className="text-xs ledger-eyebrow">CERTIFICA-SE QUE</span>
                    <h4 className="text-lg sm:text-xl font-serif font-bold text-cream-100 tracking-wide m-0 italic">
                      {studentFull}
                    </h4>
                  </div>

                  <div className="space-y-1">
                    <p className="m-0 text-2xs font-semibold text-gold-400">Concluiu com êxito o programa</p>
                    <p className="m-0 font-serif text-base font-semibold leading-snug text-cream-100">
                      {courseTitle}
                    </p>
                  </div>

                  <dl className="grid grid-cols-2 gap-4 pt-2">
                    <div>
                      <dt className="text-2xs text-cream-200/75">Data de emissão</dt>
                      <dd className="m-0 text-sm font-semibold tabular text-cream-100">{rawDate}</dd>
                    </div>
                    <div>
                      <dt className="text-2xs text-cream-200/75">Código de registo</dt>
                      <dd className="m-0 break-all text-sm font-semibold tabular text-cream-100">{serial}</dd>
                    </div>
                  </dl>
                </div>

                {/* Bottom Actions footer */}
                <div className="border-t border-white/10 pt-4 flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-4 mt-4 w-full">
                  <div className="flex items-center gap-3">
                    <div className="p-1 bg-cream-100 rounded flex items-center justify-center shrink-0">
                      <QrCode size={36} className="text-slate-950" />
                    </div>
                    <div>
                      <span className="block text-2xs text-cream-200/75">Verificação pública</span>
                      <button
                        type="button"
                        onClick={() => handleVerifyOnPortal(serial)}
                        className="flex min-h-8 items-center gap-1 bg-transparent p-0 text-sm font-semibold text-gold-400 underline-offset-4 hover:underline"
                      >
                        Verificar no site <ExternalLink size={12} aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <button
                    onClick={() => triggerExport(cert.id, courseTitle)}
                    disabled={downloadingId !== null}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-gold-400 px-4 text-sm font-semibold text-ink-900 transition-colors hover:bg-gold-200 disabled:opacity-60"
                  >
                    {downloadingId === cert.id ? (
                      <span className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-ink-900 border-t-transparent" aria-hidden="true" />
                    ) : (
                      <>
                        <Download size={15} aria-hidden="true" />
                        <span>{downloadingId === cert.id ? 'A preparar…' : 'Descarregar PDF'}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

    </div>
  );
}
