import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ClipboardList, 
  Calendar, 
  CheckCircle, 
  AlertTriangle, 
  ArrowRight,
  Upload,
  Paperclip,
  Check,
  Loader2,
  AlertCircle
} from 'lucide-react';
import { academicService } from '../../services/supabase/academicService';
import { supabase } from '../../lib/supabase/client';
import { Assignment, AssignmentSubmission } from '../../types';
import { useToast } from '../ui/Toast';

interface StudentTasksTabProps {
  userId?: string;
}

interface TaskItem {
  id: string;
  title: string;
  description: string;
  dueDate: string;
  points: number;
  status: 'PENDING' | 'COMPLETED' | 'OVERDUE';
  submittedFile?: string;
  feedback?: {
    score: number;
    text: string;
  };
}

export default function StudentTasksTab({ userId }: StudentTasksTabProps) {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState<'PENDING' | 'COMPLETED' | 'OVERDUE'>('PENDING');
  const [isSubmitOpen, setIsSubmitOpen] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string>('');
  const [fileToUpload, setFileToUpload] = useState<File | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [successAnimation, setSuccessAnimation] = useState(false);
  const [loading, setLoading] = useState(true);
  const [tasks, setTasks] = useState<TaskItem[]>([]);

  const fetchTasksAndSubmissions = async () => {
    if (!userId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      // 1. Buscar tarefas ativas dos cursos matriculados
      const rawAssignments: Assignment[] = await academicService.getStudentAssignments(userId);
      
      // 2. Buscar submissões do aluno para estas tarefas
      const { data: submissions, error: subError } = await supabase
        .from('assignment_submissions')
        .select('*')
        .eq('student_id', userId);

      if (subError) throw subError;

      const submissionsMap = new Map<string, AssignmentSubmission>();
      if (submissions) {
        (submissions as AssignmentSubmission[]).forEach(sub => {
          submissionsMap.set(sub.assignment_id, sub);
        });
      }

      const formattedTasks: TaskItem[] = rawAssignments.map(asm => {
        const submission = submissionsMap.get(asm.id);
        const hasSubmission = !!submission;
        
        let status: 'PENDING' | 'COMPLETED' | 'OVERDUE' = 'PENDING';
        if (hasSubmission) {
          status = 'COMPLETED';
        } else if (asm.due_date && new Date(asm.due_date) < new Date()) {
          status = 'OVERDUE';
        }

        // Formatar data
        let formattedDate = '';
        if (asm.due_date) {
          const d = new Date(asm.due_date);
          formattedDate = d.toLocaleDateString('pt-AO') + ' ' + d.toLocaleTimeString('pt-AO', { hour: '2-digit', minute: '2-digit' });
        }

        return {
          id: asm.id,
          title: asm.titulo,
          description: asm.descricao || 'Nenhuma instrução complementar fornecida.',
          dueDate: formattedDate,
          points: 100, // Pontuação padrão recomendada
          status,
          submittedFile: submission?.submission_url 
            ? submission.submission_url.split('/').pop() || 'Ficheiro de Submissão'
            : undefined,
          feedback: submission?.feedback || submission?.grade !== null && submission?.grade !== undefined
            ? {
                score: Number(submission.grade) || 0,
                text: submission.feedback || 'Tarefa avaliada pelo corpo docente.'
              }
            : undefined
        };
      });

      setTasks(formattedTasks);
      
      if (formattedTasks.length > 0 && !selectedTaskId) {
        setSelectedTaskId(formattedTasks[0].id);
      }
    } catch (err) {
      console.error('Erro ao carregar tarefas do aluno:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasksAndSubmissions();
  }, [userId]);

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') { setIsSubmitOpen(false); setFileToUpload(null); setUploadedFileName(null); } };
    if (isSubmitOpen) window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [isSubmitOpen]);

  const filteredTasks = tasks.filter(t => t.status === activeTab);

  const handleDragOver = (e: any) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = () => {
    setDragOver(false);
  };

  const handleDrop = (e: any) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      setFileToUpload(file);
      setUploadedFileName(file.name);
    }
  };

  const handleFileChange = (e: any) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      setFileToUpload(file);
      setUploadedFileName(file.name);
    }
  };

  const handleSubmitTask = async () => {
    if (!fileToUpload || !selectedTaskId || !userId) return;
    setSuccessAnimation(true);
    try {
      const formData = new FormData();
      formData.append('assignmentId', selectedTaskId);
      formData.append('file', fileToUpload);
      formData.append('text', `Submissão do ficheiro ${fileToUpload.name}`);
      const { data, error } = await supabase.functions.invoke('student-files?action=upload-submission', { body: formData });
      if (error || data?.error) throw new Error(error?.message || data?.error || 'Falha ao enviar tarefa.');
      await fetchTasksAndSubmissions();
      setFileToUpload(null); setUploadedFileName(null); setIsSubmitOpen(false); setActiveTab('COMPLETED');
      toast.success('Tarefa enviada com segurança para correção.');
    } catch (err) {
      console.error('Erro ao submeter tarefa:', err);
      toast.error(`Erro ao submeter arquivo: ${(err as any).message || 'falha desconhecida'}`);
    } finally { setSuccessAnimation(false); }
  };

  const currentUploadTask = tasks.find(t => t.id === selectedTaskId);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start relative text-left">
      <div className="absolute top-[-5%] right-[-5%] w-[40%] h-[40%] bg-gradient-to-br from-gold-600/5 to-transparent rounded-full blur-[100px] pointer-events-none" />
      
      {/* Left Columns - Tasks Folder Directory List */}
      <div className="lg:col-span-8 space-y-4">
        
        <div className="bg-cream-100 dark:bg-ink-900 p-5 rounded-3xl border border-gray-150 dark:border-ink-800/60 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 relative overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(200,155,60,0.04),transparent_50%)] pointer-events-none" />
          <div className="relative z-10">
            <span className="text-xs ledger-eyebrow mb-1">Avaliações Letivas</span>
            <h3 className="text-lg font-serif font-semibold text-ink-900 dark:text-cream-100 m-0">Minhas Tarefas Académicas</h3>
          </div>

          <div className="grid w-full grid-cols-3 gap-1 rounded-xl border border-gray-150 bg-cream-200 p-1 dark:border-ink-850 dark:bg-ink-800/60 sm:w-auto" role="tablist" aria-label="Estado das tarefas">
            {(['PENDING', 'COMPLETED', 'OVERDUE'] as const).map(tab => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={activeTab === tab}
                aria-controls="student-tasks-list"
                onClick={() => setActiveTab(tab)}
                className={`min-h-10 min-w-0 rounded-lg px-2 py-2 text-center text-sm font-semibold leading-tight transition-colors sm:px-3 ${
                  activeTab === tab
                    ? 'bg-ink-900 text-white dark:bg-gold-400 dark:text-ink-900'
                    : 'text-muted-strong hover:bg-cream-150 hover:text-ink-900 dark:hover:bg-ink-800 dark:hover:text-cream-100'
                }`}
              >
                {tab === 'PENDING' ? 'Pendentes' : tab === 'COMPLETED' ? 'Concluídas' : 'Em atraso'}
              </button>
            ))}
          </div>
        </div>

        {/* Display tasks mapping */}
        <div id="student-tasks-list" role="tabpanel" className="space-y-3">
          {loading ? (
            <div className="py-16 bg-cream-100 dark:bg-ink-900 rounded-3xl border border-gray-150 dark:border-ink-800/60 text-center text-muted-strong font-mono text-xs flex flex-col items-center justify-center gap-2">
              <Loader2 className="w-6 h-6 animate-spin text-gold-600" />
              <p className="m-0">A carregar tarefas académicas...</p>
            </div>
          ) : filteredTasks.length === 0 ? (
            <div className="py-16 bg-cream-100 dark:bg-ink-900 rounded-3xl border border-gray-150 dark:border-ink-800/60 text-center text-muted-strong font-mono text-xs flex flex-col items-center justify-center">
              <CheckCircle size={24} className="text-emerald-600 mb-2" />
              <h4 className="font-serif font-semibold text-ink-900 dark:text-cream-100 text-sm mb-1">Sem tarefas nesta pasta</h4>
              <p className="m-0 max-w-xs text-center text-sm text-muted-strong">
                Tudo em ordem em sua agenda académica para esta secção!
              </p>
            </div>
          ) : (
            filteredTasks.map(task => (
              <article
                key={task.id}
                className="ledger-panel flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
              >
                <div className="space-y-2 flex-1 relative z-10">
                  <div className="flex flex-wrap items-center gap-2">
                    {task.status === 'PENDING' && <ClipboardList className="h-4 w-4 shrink-0 text-accent dark:text-gold-400" aria-hidden="true" />}
                    {task.status === 'COMPLETED' && <CheckCircle className="h-4 w-4 shrink-0 text-success-700" aria-hidden="true" />}
                    {task.status === 'OVERDUE' && <AlertTriangle className="h-4 w-4 shrink-0 text-danger-700" aria-hidden="true" />}
                    <span className="rounded border border-cream-250 bg-cream-150 px-2 py-0.5 text-2xs font-semibold text-ink-900 dark:border-ink-750 dark:bg-ink-800 dark:text-cream-100">
                      {task.points} pontos
                    </span>
                    {task.status === 'PENDING' && (
                      <span className="text-2xs font-semibold text-warning">
                        {task.dueDate ? `Prazo: ${task.dueDate}` : 'Sem prazo definido'}
                      </span>
                    )}
                  </div>

                  <h4 className="text-sm font-serif font-semibold text-ink-900 dark:text-cream-100 mb-1 leading-snug">{task.title}</h4>
                  <p className="text-sm text-muted-strong dark:text-cream-100/70 font-sans leading-normal m-0">{task.description}</p>
                  
                  {task.submittedFile && (
                    <div className="pt-2 flex items-center gap-1.5 text-2xs text-emerald-700 dark:text-emerald-400 font-mono">
                      <Paperclip size={10} />
                      <span>Ficheiro submetido: {task.submittedFile}</span>
                    </div>
                  )}

                  {task.feedback && (
                    <div className="mt-3 p-3 bg-cream-250 dark:bg-ink-800 border border-gray-150 dark:border-ink-750 rounded-xl space-y-1">
                      <div className="flex items-center justify-between text-xs font-mono text-body/75 dark:text-cream-200/75">
                        <span>FEEDBACK DO DOCENTE</span>
                        <span className="font-bold text-gold-600">{task.feedback.score} / 100</span>
                      </div>
                      <p className="m-0 text-sm italic text-body/85 dark:text-cream-200/80">“{task.feedback.text}”</p>
                    </div>
                  )}
                </div>

                <div className="shrink-0 w-full sm:w-auto relative z-10">
                  {task.status !== 'COMPLETED' ? (
                    <button
                      onClick={() => {
                        setSelectedTaskId(task.id);
                        setIsSubmitOpen(true);
                      }}
                      className="ledger-primary inline-flex min-h-11 w-full items-center justify-center gap-2 px-4 sm:w-auto"
                    >
                      <span>Submeter trabalho</span>
                      <ArrowRight size={14} aria-hidden="true" />
                    </button>
                  ) : (
                    <div className="flex select-none items-center justify-center gap-1 rounded-lg border border-success/30 bg-success-soft px-3 py-2 text-xs font-semibold text-success-700 dark:bg-success/10">
                      <Check size={14} aria-hidden="true" />
                      <span>Entregue</span>
                    </div>
                  )}
                </div>
              </article>
            ))
          )}
        </div>

      </div>

      {/* Right Column: Submit Form Drawer Section */}
      <div className="lg:col-span-4 relative z-10">
        {isSubmitOpen && currentUploadTask ? (
          <div className="bg-cream-100 dark:bg-ink-900 p-5 rounded-3xl border border-gold-600/30 dark:border-gold-600/40 shadow-md text-left space-y-4 sticky top-28 overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-b from-gold-600/[0.02] to-transparent pointer-events-none" />
            <div className="border-b border-gray-150 dark:border-ink-800/60 pb-3 flex justify-between items-center relative z-10">
              <div>
                <span className="text-2xs font-mono text-muted-strong uppercase tracking-widest font-bold">SUBMISSÃO DIGITAL MPA</span>
                <h4 className="text-xs font-serif font-semibold text-ink-900 dark:text-cream-100 m-0">Enviar Minuta Jurídica</h4>
              </div>
              <button 
                onClick={() => { setIsSubmitOpen(false); setUploadedFileName(null); setFileToUpload(null); }}
                className="text-muted-strong hover:text-gold-600 text-xs font-mono font-bold hover:underline bg-transparent border-0 cursor-pointer"
              >
                Cancelar
              </button>
            </div>

            <div className="p-3 bg-cream-200 dark:bg-ink-800 rounded-xl space-y-1 relative z-10">
              <span className="text-2xs font-mono text-muted-strong dark:text-cream-200/75 block uppercase">TAREFA EM FOCO:</span>
              <p className="text-2xs font-serif font-bold text-muted-strong dark:text-cream-100 m-0 leading-normal">{currentUploadTask.title}</p>
            </div>

            {/* Interactive Drag and Drop Area */}
            <div 
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-2xl p-6 text-center transition-all cursor-pointer relative flex flex-col items-center justify-center min-h-[140px] z-10 ${
                dragOver ? 'border-gold-600 bg-amber-50/20 dark:bg-gold-600/10 shadow-inner' : 'border-gray-200 dark:border-ink-800 hover:border-gold-600/50 dark:hover:border-gold-600/50'
              }`}
            >
              <input
                type="file"
                id="file-task-upload"
                aria-label="Selecionar ficheiro para submissão"
                className="absolute inset-0 opacity-0 cursor-pointer"
                onChange={handleFileChange}
                accept=".pdf,.docx,.doc"
              />
              <Upload size={24} className="text-gold-600 mb-2 fill-transparent" />
              <p className="text-xs font-medium text-muted-strong dark:text-cream-100/80 m-0">Arraste a minuta em PDF ou DOCX</p>
              <p className="text-xs font-mono text-muted-strong dark:text-cream-150 mt-1 m-0">ou clique para selecionar do computador</p>
            </div>

            {uploadedFileName && (
              <div className="p-3 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-400 rounded-xl flex items-center justify-between relative z-10">
                <span className="font-mono truncate max-w-[170px] block">{uploadedFileName}</span>
                <CheckCircle size={14} className="text-emerald-600 flex-shrink-0" />
              </div>
            )}

            <button
              onClick={handleSubmitTask}
              disabled={!fileToUpload || successAnimation}
              className="w-full py-2.5 bg-gradient-to-r from-gold-600 to-gold-500 text-cream-100 hover:scale-[1.02] active:scale-95 disabled:opacity-40 rounded-xl text-2xs font-mono font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer border-0 relative z-10"
            >
              {successAnimation ? (
                <>
                  <Loader2 size={14} className="animate-spin text-cream-100 mr-1" />
                  Salvando Cópia no LMS...
                </>
              ) : (
                <>
                  <Check size={12} />
                  Confirmar Submissão Digital
                </>
              )}
            </button>
          </div>
        ) : (
          <div className="bg-cream-100 dark:bg-ink-900 p-5 rounded-3xl border border-gray-150 dark:border-ink-800/60 shadow-xs text-center py-10 space-y-3 sticky top-28 overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-b from-gold-600/[0.01] to-transparent pointer-events-none" />
            <ClipboardList size={28} className="text-gold-600 mx-auto opacity-75 relative z-10" />
            <h4 className="text-xs font-serif font-semibold text-ink-900 dark:text-cream-100 m-0 relative z-10">Submissão Facilitada</h4>
            <p className="text-2xs text-muted-strong dark:text-cream-100/70 font-sans leading-relaxed max-w-[190px] mx-auto m-0 relative z-10">Selecione o botão <strong>Submeter Minuta</strong> em qualquer tarefa ativa para carregar suas respostas.</p>
          </div>
        )}
      </div>

    </div>
  );
}
