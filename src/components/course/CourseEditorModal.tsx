import React, { useMemo, useState, useEffect } from 'react';
import {
  X, Upload, BookOpen, Users, Plus, Trash2, Edit2, Save,
  AlertCircle, Check, CheckCircle2, Calendar, FileText,
  ArrowLeft, ArrowUp, ArrowDown, Eye, Bold, Italic, List, Heading, HelpCircle, Loader2
} from 'lucide-react';
import { canMove, moveLabel, reorderUpdates } from '../../lib/lessons/ordering';
import QuizQuestionCard from '../quiz/QuizQuestionCard';
import AutosaveHint from '../lessons/AutosaveHint';
import { useAutosave } from '../../hooks/useAutosave';
import {
  emptyQuestion,
  invalidQuestions,
  questionProblems,
  PROBLEM_TEXT,
  type QuizQuestion,
} from '../../lib/quiz/quiz';
import { supabase } from '../../lib/supabase/client';
import { courseService, SupabaseCourse } from '../../services/supabase/courseService';
import { lessonService, SupabaseLesson } from '../../services/supabase/lessonService';
import { enrollmentService } from '../../services/supabase/enrollmentService';
import StudentSelector from '../instructor/StudentSelector';
import { useAuth } from '../auth/AuthProvider';
import { useToast } from '../ui/Toast';
import ConfirmDialog from '../admin/ConfirmDialog';

interface CourseEditorModalProps {
  courseId?: string; // If undefined, we are creating a new course
  teacherId?: string; // Teacher associated with the course
  onClose: () => void;
  onSave: (course: any) => void;
}

export default function CourseEditorModal({
  courseId: initialCourseId,
  teacherId: initialTeacherId,
  onClose,
  onSave
}: CourseEditorModalProps) {
  const { role: userRole, user } = useAuth();
  const toast = useToast();
  const [courseId, setCourseId] = useState<string | undefined>(initialCourseId);
  const [activeTab, setActiveTab] = useState<'details' | 'lessons' | 'students' | 'materials'>('details');
  const [isSaving, setIsSaving] = useState(false);

  // Selected teacher ID state and teachers list
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>(initialTeacherId || '');
  const [teachers, setTeachers] = useState<any[]>([]);
  const [loadingTeachers, setLoadingTeachers] = useState(false);

  const isAdmin = userRole === 'ADMIN';

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [onClose]);

  // Fetch instructors if user is Admin
  useEffect(() => {
    const fetchTeachers = async () => {
      try {
        setLoadingTeachers(true);
        const { data, error } = await supabase
          .from('users')
          .select('id, nome_completo')
          .eq('role', 'PROFESSOR');

        if (error) throw error;
        setTeachers(data || []);
      } catch (err) {
        console.error('Error fetching teachers:', err);
      } finally {
        setLoadingTeachers(false);
      }
    };

    if (isAdmin) {
      fetchTeachers();
    }
  }, [isAdmin]);

  useEffect(() => {
    if (initialTeacherId) {
      setSelectedTeacherId(initialTeacherId);
    }
  }, [initialTeacherId]);

  // Course Fields State
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState<string>('');
  const [category, setCategory] = useState('Geral');
  const [level, setLevel] = useState('Intermédio');
  const [duration, setDuration] = useState('12 Semanas');
  const [status, setStatus] = useState<'DRAFT' | 'PUBLISHED' | 'ARCHIVED'>('DRAFT');
  const [thumbnail, setThumbnail] = useState('');
  const [uploadingCover, setUploadingCover] = useState(false);

  // Lessons list & states
  const [lessons, setLessons] = useState<SupabaseLesson[]>([]);
  const [loadingLessons, setLoadingLessons] = useState(false);
  const [editingLesson, setEditingLesson] = useState<Partial<SupabaseLesson> | null>(null);
  const [lessonTitle, setLessonTitle] = useState('');
  const [lessonDesc, setLessonDesc] = useState('');
  const [lessonVideo, setLessonVideo] = useState('');
  const [lessonDuration, setLessonDuration] = useState('45 min');
  const [lessonStatus, setLessonStatus] = useState<'DRAFT' | 'PUBLISHED'>('DRAFT');
  const [lessonStartsAt, setLessonStartsAt] = useState('');
  const [lessonEndsAt, setLessonEndsAt] = useState('');

  // Quiz Builder states
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  // Qual pergunta está a ser vista com os olhos do aluno (null = nenhuma).
  const [previewQuestion, setPreviewQuestion] = useState<number | null>(null);

  // Lesson Target states
  const [targetType, setTargetType] = useState<'ALL' | 'SPECIFIC'>('ALL');
  const [selectedTargetStudentIds, setSelectedTargetStudentIds] = useState<string[]>([]);

  // Enrolled Students list
  const [enrolledStudents, setEnrolledStudents] = useState<any[]>([]);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [showStudentSelector, setShowStudentSelector] = useState(false);
  const [materialLessonId, setMaterialLessonId] = useState('');
  const [materialTitle, setMaterialTitle] = useState('');
  const [materialFile, setMaterialFile] = useState<File | null>(null);
  const [uploadingMaterial, setUploadingMaterial] = useState(false);

  // External video URL feedback (links from any supported provider are accepted).
  const [cloudinaryWarning, setCloudinaryWarning] = useState(false);
  const [confirmation, setConfirmation] = useState<{ kind: 'remove-student' | 'delete-lesson' | 'discard-lesson'; id?: string } | null>(null);

  // Load course details if editing
  useEffect(() => {
    if (courseId) {
      loadCourseDetails(courseId);
      loadLessons(courseId);
      loadEnrolledStudents(courseId);
    }
  }, [courseId]);

  const loadCourseDetails = async (id: string) => {
    try {
      const course = await courseService.getCourseById(id);
      if (course) {
        setTitle(course.title);
        setDescription(course.description || '');
        setPrice(course.price ? String(course.price) : '');
        setCategory(course.category || 'Geral');
        setLevel(course.level || 'Intermédio');
        setDuration(course.duration || '12 Semanas');
        setStatus(course.status || 'DRAFT');
        setThumbnail(course.thumbnail || '');
        if (course.teacher_id) {
          setSelectedTeacherId(course.teacher_id);
        }
      }
    } catch (err) {
      console.error('Error loading course details:', err);
    }
  };

  const loadLessons = async (id: string) => {
    try {
      setLoadingLessons(true);
      const list = await lessonService.getLessons(id);
      setLessons(list);
      if (!materialLessonId && list[0]?.id) setMaterialLessonId(list[0].id);
    } catch (err) {
      console.error('Error loading lessons:', err);
    } finally {
      setLoadingLessons(false);
    }
  };

  const loadEnrolledStudents = async (id: string) => {
    try {
      setLoadingStudents(true);
      const list = await enrollmentService.getCourseStudents(id);
      setEnrolledStudents(list);
    } catch (err) {
      console.error('Error loading enrolled students:', err);
    } finally {
      setLoadingStudents(false);
    }
  };

  // Format Helper for prices on other screens
  const formatKz = (val: any) => {
    if (!val) return '0 Kz';
    const num = parseFloat(val);
    if (isNaN(num)) return val;
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".") + ' Kz';
  };

  // Cover image upload
  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !courseId) return;

    try {
      setUploadingCover(true);
      const ext = file.name.split('.').pop();
      const filePath = `course-covers/${courseId}/${Date.now()}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from('media')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data } = supabase.storage.from('media').getPublicUrl(filePath);
      const publicUrl = data.publicUrl;

      setThumbnail(publicUrl);

      // Auto-update course row with thumbnail
      await courseService.updateCourse(courseId, { thumbnail: publicUrl });
    } catch (err: any) {
      console.error('Error uploading cover:', err);
      toast.error(`Erro ao carregar imagem de capa: ${err.message || err}`);
    } finally {
      setUploadingCover(false);
    }
  };

  // Save general course details
  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title) {
      toast.error('Indique o nome do curso antes de guardar.');
      return;
    }

    if (isAdmin && !selectedTeacherId) {
      toast.error('Selecione o professor responsável antes de guardar.');
      return;
    }

    try {
      setIsSaving(true);
      const cleanPrice = price ? parseFloat(price.replace(/[^\d.]/g, '')) : null;
      const slugVal = title.toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .trim();

      const payload: Partial<SupabaseCourse> & { price?: number | null } = {
        title,
        slug: slugVal,
        description,
        price: isNaN(cleanPrice as any) ? null : cleanPrice,
        category,
        level,
        duration,
        status,
        teacher_id: isAdmin ? selectedTeacherId : (selectedTeacherId || initialTeacherId || user?.id)
      };

      let savedCourse: any;
      if (courseId) {
        savedCourse = await courseService.updateCourse(courseId, payload as any);
        toast.success('Curso atualizado com sucesso.');
      } else {
        savedCourse = await courseService.createCourse(payload as any);
        setCourseId(savedCourse.id);
        toast.success('Curso criado. Agora você pode organizar aulas, materiais e matrículas.');
      }

      onSave({
        ...savedCourse,
        subtitle: savedCourse.description,
        price: formatKz(savedCourse.price)
      });
    } catch (err: any) {
      console.error('Error saving course:', err);
      toast.error(`Erro ao guardar curso: ${err.message || err}`);
    } finally {
      setIsSaving(false);
    }
  };

  // Remove an enrollment only after the accessible confirmation dialog is accepted.
  const handleRemoveStudent = (studentId: string) => setConfirmation({ kind: 'remove-student', id: studentId });
  const removeStudentConfirmed = async (studentId: string) => {
    if (!courseId) return;
    try {
      await enrollmentService.removeStudent(studentId, courseId);
      toast.success('Matrícula removida com sucesso.');
      await loadEnrolledStudents(courseId);
    } catch (err: any) {
      console.error('Error removing enrollment:', err);
      toast.error(`Erro ao remover aluno: ${err.message || err}`);
    }
  };

  // Add Enrolled students via StudentSelector
  const handleEnrollStudents = async (studentIds: string[]) => {
    if (!courseId) return;
    try {
      for (const id of studentIds) {
        await enrollmentService.enrollStudent(id, courseId);
      }
      toast.success('Aluno(s) matriculado(s) com sucesso.');
      setShowStudentSelector(false);
      loadEnrolledStudents(courseId);
    } catch (err: any) {
      console.error('Error enrolling students:', err);
      toast.error(`Erro ao matricular alunos: ${err.message || err}`);
    }
  };

  // Accept any secure external provider; only warn for malformed URLs.
  const validateVideoUrl = (url: string) => {
    setLessonVideo(url);
    if (!url) { setCloudinaryWarning(false); return; }
    try { const parsed = new URL(url); setCloudinaryWarning(!['http:', 'https:'].includes(parsed.protocol)); }
    catch { setCloudinaryWarning(true); }
  };

  // Save lesson (includes Quiz and Targets)
  const handleSaveLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lessonTitle || !courseId) return;

    if (lessonStatus === 'PUBLISHED' && (!lessonStartsAt || !lessonEndsAt)) {
      toast.error('Defina o início e o fim da janela de acesso antes de publicar a aula.');
      return;
    }

    if (lessonStartsAt && lessonEndsAt && new Date(lessonEndsAt) <= new Date(lessonStartsAt)) {
      toast.error('O fim da aula deve ser posterior ao início.');
      return;
    }

    // Uma pergunta em branco publicada é uma pergunta que ninguém consegue
    // responder. Diz-se qual é, em vez de gravar e deixar o aluno a adivinhar.
    const broken = invalidQuestions(quizQuestions);
    if (broken.length > 0) {
      const first = broken[0];
      toast.error(`Pergunta ${first.index + 1}: ${PROBLEM_TEXT[first.problems[0]]}`);
      return;
    }

    try {
      setIsSaving(true);
      const quizPayload = quizQuestions.length > 0 ? quizQuestions : null;

      const payload: Partial<SupabaseLesson> = {
        course_id: courseId,
        titulo: lessonTitle,
        descricao: lessonDesc,
        video_url: lessonVideo,
        duracao: lessonDuration,
        quiz: quizPayload,
        // scheduled_at is kept for legacy calendar compatibility; access_* is authoritative.
        scheduled_at: lessonStartsAt ? new Date(lessonStartsAt).toISOString() : null,
        access_starts_at: lessonStartsAt ? new Date(lessonStartsAt).toISOString() : null,
        access_ends_at: lessonEndsAt ? new Date(lessonEndsAt).toISOString() : null,
        status: lessonStatus
      };

      let finalLessonId = editingLesson?.id;

      if (finalLessonId) {
        // Update lesson details
        await lessonService.updateLesson(finalLessonId, payload);
      } else {
        // Create new lesson
        payload.ordem = lessons.length + 1;
        const newL = await lessonService.createLesson(payload);
        finalLessonId = newL.id;
      }

      // Handle lesson targets
      if (finalLessonId) {
        // Clear previous targets
        await supabase.from('lesson_targets').delete().eq('lesson_id', finalLessonId);

        let targetIds: string[] = [];
        if (targetType === 'ALL') {
          targetIds = enrolledStudents.map(s => s.id);
        } else {
          targetIds = selectedTargetStudentIds;
        }

        if (targetIds.length > 0) {
          const targetPayloads = targetIds.map(sid => ({
            lesson_id: finalLessonId,
            student_id: sid,
            course_id: courseId
          }));
          const { error: targetErr } = await supabase.from('lesson_targets').insert(targetPayloads);
          if (targetErr) {
            console.warn('Erro ao inserir lesson_targets:', targetErr);
          }
        }
      }

      toast.success('Aula guardada com sucesso.');
      setEditingLesson(null);
      loadLessons(courseId);
    } catch (err: any) {
      console.error('Error saving lesson:', err);
      toast.error(`Erro ao guardar aula: ${err.message || err}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleMaterialUpload = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!materialLessonId || !materialTitle.trim() || !materialFile) return;
    setUploadingMaterial(true);
    try {
      const formData = new FormData();
      formData.append('lessonId', materialLessonId);
      formData.append('title', materialTitle.trim());
      formData.append('type', materialFile.name.split('.').pop()?.toUpperCase() || 'FILE');
      formData.append('file', materialFile);
      const { data, error } = await supabase.functions.invoke('student-files?action=upload-material', { body: formData });
      if (error || data?.error) throw new Error(error?.message || data?.error || 'Falha ao enviar material.');
      setMaterialTitle(''); setMaterialFile(null);
      toast.success('Material privado enviado para a aula selecionada.');
    } catch (err: any) {
      toast.error(`Erro ao enviar material: ${err.message || err}`);
    } finally { setUploadingMaterial(false); }
  };

  // Delete a lesson only after the accessible confirmation dialog is accepted.
  /**
   * O que é guardado sozinho: só o texto que se perde se o separador fechar.
   * Estado, janela de acesso e questionário continuam no «Salvar aula», porque
   * publicar sem datas ou com perguntas por completar tem de ser travado — e
   * uma gravação automática não sabe travar.
   */
  const lessonDraft = useMemo(
    () => ({
      titulo: lessonTitle,
      descricao: lessonDesc,
      video_url: lessonVideo,
      duracao: lessonDuration,
    }),
    [lessonTitle, lessonDesc, lessonVideo, lessonDuration],
  );

  const autosave = useAutosave({
    value: lessonDraft,
    enabled: Boolean(editingLesson?.id && courseId),
    save: async (draft) => {
      if (!editingLesson?.id) return;
      await lessonService.updateLesson(editingLesson.id, draft);
    },
  });

  /**
   * Mover uma aula. A ordem existia na coluna `ordem` mas nunca era escrita —
   * a lista numerava pelo índice da resposta da base de dados. Escreve-se só o
   * que muda, e desfaz-se se o servidor recusar.
   */
  const handleMoveLesson = async (index: number, direction: 'up' | 'down') => {
    const to = direction === 'up' ? index - 1 : index + 1;
    const { items, updates } = reorderUpdates(lessons, index, to);
    if (!updates.length) return;

    const previous = lessons;
    setLessons(items);

    try {
      await lessonService.reorderLessons(updates);
    } catch {
      setLessons(previous);
      toast.error('Não foi possível guardar a nova ordem das aulas.');
    }
  };

  const handleDeleteLesson = (lessonId: string) => setConfirmation({ kind: 'delete-lesson', id: lessonId });
  const deleteLessonConfirmed = async (lessonId: string) => {
    if (!courseId) return;
    try {
      await lessonService.deleteLesson(lessonId);
      toast.success('Aula eliminada com sucesso.');
      await loadLessons(courseId);
    } catch (err: any) {
      console.error('Error deleting lesson:', err);
      toast.error(`Erro ao eliminar aula: ${err.message || err}`);
    }
  };

  // Load lesson details into editor
  const handleOpenLessonEditor = async (lesson?: SupabaseLesson) => {
    if (lesson) {
      // Editing
      setEditingLesson(lesson);
      setLessonTitle(lesson.titulo);
      setLessonDesc(lesson.descricao || '');
      setLessonVideo(lesson.video_url || '');
      setLessonDuration(lesson.duracao || '45 min');
      setLessonStatus(lesson.status === 'PUBLISHED' ? 'PUBLISHED' : 'DRAFT');
      setLessonStartsAt((lesson.access_starts_at || lesson.scheduled_at) ? new Date(lesson.access_starts_at || lesson.scheduled_at || '').toISOString().slice(0, 16) : '');
      setLessonEndsAt(lesson.access_ends_at ? new Date(lesson.access_ends_at).toISOString().slice(0, 16) : '');
      setQuizQuestions(lesson.quiz || []);

      // Load current targets
      const { data: targets } = await supabase
        .from('lesson_targets')
        .select('student_id')
        .eq('lesson_id', lesson.id);

      const targetIds = (targets || []).map(t => t.student_id);
      if (targetIds.length === enrolledStudents.length && enrolledStudents.length > 0) {
        setTargetType('ALL');
        setSelectedTargetStudentIds([]);
      } else {
        setTargetType('SPECIFIC');
        setSelectedTargetStudentIds(targetIds);
      }
    } else {
      // Creating
      setEditingLesson({});
      setLessonTitle('');
      setLessonDesc('');
      setLessonVideo('');
      setLessonDuration('45 min');
      setLessonStatus('DRAFT');
      setLessonStartsAt('');
      setLessonEndsAt('');
      setQuizQuestions([]);
      setTargetType('ALL');
      setSelectedTargetStudentIds([]);
    }
    setCloudinaryWarning(false);
  };

  // Rich Text Editor Helpers
  const insertTextMarkup = (markupOpen: string, markupClose: string) => {
    const txtArea = document.getElementById('lesson-desc-editor') as HTMLTextAreaElement;
    if (!txtArea) return;
    const start = txtArea.selectionStart;
    const end = txtArea.selectionEnd;
    const text = txtArea.value;
    const selected = text.substring(start, end);
    const replacement = markupOpen + selected + markupClose;
    setLessonDesc(text.substring(0, start) + replacement + text.substring(end));
    setTimeout(() => {
      txtArea.focus();
      txtArea.setSelectionRange(start + markupOpen.length, start + markupOpen.length + selected.length);
    }, 10);
  };

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="course-editor-title" className="fixed inset-0 bg-black/60 dark:bg-black/85 backdrop-blur-xs flex items-center justify-center p-4 z-40 animate-fadeIn overflow-y-auto">
      <div className="bg-cream-100 dark:bg-ink-900 rounded-3xl max-w-4xl w-full overflow-hidden border border-gray-150 dark:border-ink-800/60 shadow-2xl flex flex-col max-h-[90vh] relative my-8">

        {/* Header decoration */}
        <div className="absolute top-[-5%] left-[-5%] w-[45%] h-[45%] bg-gradient-to-br from-gold-600/5 to-transparent rounded-full blur-[90px] pointer-events-none" />

        {/* Modal Header */}
        <div className="p-6 border-b border-gray-150 dark:border-ink-800/60 flex justify-between items-center bg-cream-200 dark:bg-ink-950/40 relative z-10">
          <div>
            <h3 id="course-editor-title" className="text-lg font-serif font-semibold text-ink-900 dark:text-cream-100 m-0">
              {courseId ? `Editor do Programa: ${title}` : 'Criar novo curso'}
            </h3>
            <p className="text-2xs font-mono text-gold-600 tracking-wide uppercase mt-1">
              {courseId ? `ID: ${courseId}` : 'Configuração do Rascunho Curricular'}
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Fechar editor de curso"
            className="p-1.5 hover:bg-cream-250 dark:hover:bg-ink-800 rounded-full text-muted-strong hover:text-gray-650 dark:hover:text-cream-100 transition-colors border-0 bg-transparent cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Navigation Tabs (only shown if course was already created) */}
        {courseId && (
          <div className="flex gap-1 overflow-x-auto border-b border-gray-150 bg-cream-150 px-4 dark:border-ink-800/40 dark:bg-ink-900/40 sm:px-6 relative z-10">
            {[
              { id: 'details', label: 'Visão geral', icon: <FileText size={13} /> },
              { id: 'lessons', label: `Aulas (${lessons.length})`, icon: <BookOpen size={13} /> },
              { id: 'materials', label: 'Materiais', icon: <Upload size={13} /> },
              { id: 'students', label: `Alunos (${enrolledStudents.length})`, icon: <Users size={13} /> }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  if (editingLesson) {
                    setConfirmation({ kind: 'discard-lesson', id: tab.id });
                    return;
                  }
                  setActiveTab(tab.id as any);
                }}
                className={`shrink-0 rounded-lg px-3 py-2.5 flex items-center gap-1.5 font-mono text-xs font-bold uppercase transition-all cursor-pointer bg-transparent border-0 ${
                  activeTab === tab.id
                    ? 'bg-cream-150 text-accent-strong dark:bg-gold-600/15 dark:text-gold-400'
                    : 'text-muted-strong hover:bg-cream-200 hover:text-gray-650 dark:hover:bg-ink-800 dark:hover:text-cream-200'
                }`}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </div>
        )}

        {/* Modal Body Container */}
        <div className="flex-grow overflow-y-auto p-6 relative z-10 max-h-[60vh]">

          {/* TAB 1: GENERAL DETAILS */}
          {activeTab === 'details' && (
            <form onSubmit={handleSaveCourse} className="space-y-6 text-left">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

                {/* Column 1: Cover image */}
                <div className="space-y-3">
                  <span className="block text-xs font-mono text-muted-strong uppercase tracking-widest font-black">Capa do curso</span>
                  <div className="relative group aspect-video rounded-2xl overflow-hidden bg-cream-200 dark:bg-ink-950 border border-gray-250 dark:border-ink-800 flex items-center justify-center">
                    {thumbnail ? (
                      <>
                        <img
                          src={thumbnail}
                          alt="Capa do Curso"
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                        {courseId && (
                          <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <label htmlFor="course-cover-file" className="px-3 py-1.5 bg-gold-600 text-slate-950 rounded-xl text-2xs font-mono font-bold uppercase cursor-pointer">
                              Substituir
                            </label>
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="text-center p-4">
                        <Upload className="mx-auto text-muted-strong mb-2" size={24} />
                        <span className="text-xs text-muted-strong font-mono">Nenhuma capa carregada</span>
                      </div>
                    )}
                    {uploadingCover && (
                      <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                        <Loader2 className="animate-spin text-gold-600" size={20} />
                      </div>
                    )}
                  </div>
                  {courseId ? (
                    <div className="text-center">
                      <label
                        htmlFor="course-cover-file"
                        className="text-2xs font-mono font-bold text-gold-600 uppercase hover:underline cursor-pointer"
                      >
                        {uploadingCover ? 'Enviando...' : 'Carregar Capa Real'}
                      </label>
                      <input
                        type="file"
                        id="course-cover-file"
                        accept="image/*"
                        onChange={handleCoverUpload}
                        className="hidden"
                      />
                    </div>
                  ) : (
                    <p className="text-xs text-muted-strong text-center leading-normal">
                      Poderá enviar uma imagem de capa real logo após salvar o rascunho inicial do curso.
                    </p>
                  )}
                </div>

                {/* Column 2: Core parameters */}
                <div className="md:col-span-2 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="block text-xs ledger-eyebrow">Nome do curso</label>
                      <input
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="Ex: Introdução ao Direito de Exploração de Hidrocarbonetos..."
                        required
                        className="w-full p-2.5 bg-cream-150 dark:bg-ink-950 border border-gray-250 dark:border-ink-850 text-ink-900 dark:text-cream-100 rounded-xl text-xs font-serif font-semibold focus:border-gold-600"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block text-xs ledger-eyebrow">Preço (Mensalidade)</label>
                      <div className="relative">
                        <input
                          type="number"
                          value={price}
                          onChange={(e) => setPrice(e.target.value)}
                          placeholder="Ex: 450000"
                          className="w-full pl-3 pr-10 py-2.5 bg-cream-150 dark:bg-ink-950 border border-gray-250 dark:border-ink-850 text-ink-900 dark:text-cream-100 rounded-xl text-xs font-mono focus:border-gold-600"
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-strong text-xs font-mono font-bold">Kz</span>
                      </div>
                      <p className="text-xs text-muted-strong italic">O preço é registado em moeda local. Visualização formatada: {formatKz(price)}</p>
                    </div>
                  </div>

                  {isAdmin && (
                    <div className="space-y-1">
                      <label className="block text-xs ledger-eyebrow">Atribuir ao Professor *</label>
                      <select
                        value={selectedTeacherId}
                        onChange={(e) => setSelectedTeacherId(e.target.value)}
                        required
                        className="w-full p-2.5 bg-cream-150 dark:bg-ink-950 border border-gray-250 dark:border-ink-850 text-ink-900 dark:text-cream-100 rounded-xl text-xs focus:border-gold-600 font-sans"
                      >
                        <option value="">-- Selecione o Professor --</option>
                        {teachers.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.nome_completo}
                          </option>
                        ))}
                      </select>
                      {loadingTeachers && <span className="text-xs text-gold-600 animate-pulse font-mono">A carregar lista de professores...</span>}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-1">
                      <label className="block text-xs ledger-eyebrow">Categoria</label>
                      <input
                        type="text"
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        placeholder="Ex: Regulamentar / Petróleo"
                        className="w-full p-2.5 bg-cream-150 dark:bg-ink-950 border border-gray-250 dark:border-ink-850 text-ink-900 dark:text-cream-100 rounded-xl text-xs focus:border-gold-600"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs ledger-eyebrow">Nível de Rigor</label>
                      <select
                        value={level}
                        onChange={(e) => setLevel(e.target.value)}
                        className="w-full p-2.5 bg-cream-150 dark:bg-ink-950 border border-gray-250 dark:border-ink-850 text-ink-900 dark:text-cream-100 rounded-xl text-xs focus:border-gold-600"
                      >
                        <option value="Iniciante">Iniciante</option>
                        <option value="Intermédio">Intermédio</option>
                        <option value="Avançado">Avançado</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs ledger-eyebrow">Duração Estipulada</label>
                      <input
                        type="text"
                        value={duration}
                        onChange={(e) => setDuration(e.target.value)}
                        placeholder="Ex: 10 Semanas"
                        className="w-full p-2.5 bg-cream-150 dark:bg-ink-950 border border-gray-250 dark:border-ink-850 text-ink-900 dark:text-cream-100 rounded-xl text-xs focus:border-gold-600"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-xs ledger-eyebrow">Descrição Curricular</label>
                    <textarea
                      rows={3}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Indique os objetivos primários de ensino e abrangência metodológica no Huambo..."
                      className="w-full p-2.5 bg-cream-150 dark:bg-ink-950 border border-gray-250 dark:border-ink-850 text-ink-900 dark:text-cream-100 rounded-xl text-xs focus:border-gold-600 resize-none"
                    />
                  </div>

                  <div className="flex justify-between items-center pt-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs ledger-eyebrow">Estado de Publicação:</span>
                      <select
                        value={status}
                        onChange={(e: any) => setStatus(e.target.value)}
                        className="px-3 py-1 bg-cream-150 dark:bg-ink-950 border border-gray-250 dark:border-ink-850 text-2xs font-mono font-bold uppercase rounded-xl text-current"
                      >
                        <option value="DRAFT">Rascunho (Privado)</option>
                        <option value="PUBLISHED">Publicado (Visível)</option>
                        <option value="ARCHIVED">Arquivado</option>
                      </select>
                    </div>

                    <button
                      type="submit"
                      disabled={isSaving}
                      className="px-5 py-2 bg-ink-900 dark:bg-gold-600 text-cream-100 dark:text-slate-950 hover:bg-gold-600 hover:text-slate-900 font-mono font-bold text-2xs uppercase rounded-xl border-0 flex items-center gap-1.5 cursor-pointer shadow-sm"
                    >
                      {isSaving ? <Loader2 className="animate-spin" size={12} /> : <Save size={12} />}
                      {courseId ? 'Salvar Detalhes' : 'Criar Curso'}
                    </button>
                  </div>
                </div>

              </div>
            </form>
          )}

          {/* TAB 2: LESSON GRADE */}
          {activeTab === 'lessons' && courseId && (
            <div className="space-y-6">
              {!editingLesson ? (
                // Lessons List View
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <h4 className="font-serif font-semibold text-sm text-ink-900 dark:text-cream-100 m-0">Grade de Conteúdos Letivos</h4>
                      <p className="text-xs text-muted-strong mt-0.5">Planeie as exposições cronológicas, videoconferências associadas e exames rápidos.</p>
                    </div>
                    <button
                      onClick={() => handleOpenLessonEditor()}
                      className="px-3.5 py-1.5 bg-ink-900 dark:bg-gold-600 text-cream-100 dark:text-slate-950 hover:bg-gold-600 rounded-xl text-2xs font-mono font-bold uppercase transition-all flex items-center gap-1.5 border-0 cursor-pointer"
                    >
                      <Plus size={12} /> Nova Aula
                    </button>
                  </div>

                  {loadingLessons ? (
                    <div className="py-12 flex flex-col items-center justify-center space-y-2">
                      <Loader2 className="animate-spin text-gold-600" size={24} />
                      <span className="text-xs font-mono text-muted-strong">Carregando plano de aulas...</span>
                    </div>
                  ) : lessons.length === 0 ? (
                    <div className="py-12 text-center text-xs font-mono text-muted-strong border border-dashed border-gray-250 dark:border-ink-800/60 rounded-2xl">
                      Nenhuma aula estruturada para este programa de estudos. Comece por criar uma!
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {lessons.map((lesson, idx) => (
                        <div
                          key={lesson.id}
                          className="p-4 bg-cream-150 dark:bg-ink-950/20 border border-gray-200 dark:border-ink-850 rounded-2xl flex flex-col sm:flex-row justify-between sm:items-center gap-4 text-left"
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="px-2 py-0.5 bg-gold-600/10 text-gold-600 text-2xs font-mono font-bold rounded">
                                AULA #{idx + 1}
                              </span>
                              <span className={`px-1.5 py-0.5 rounded text-2xs font-mono font-bold uppercase ${
                                lesson.status === 'PUBLISHED' ? 'bg-emerald-100 dark:bg-emerald-950/30 text-emerald-800' : 'bg-amber-100 dark:bg-amber-950/30 text-warning'
                              }`}>
                                {lesson.status === 'PUBLISHED' ? 'Publicada' : 'Rascunho'}
                              </span>
                              {lesson.scheduled_at && (
                                <span className="text-2xs text-muted-strong flex items-center gap-1">
                                  <Calendar size={10} /> {new Date(lesson.scheduled_at).toLocaleDateString('pt-AO')}
                                </span>
                              )}
                            </div>
                            <h5 className="font-serif font-semibold text-xs text-ink-900 dark:text-cream-100 m-0 mt-1">
                              {lesson.titulo}
                            </h5>
                            <p className="text-xs text-muted-strong font-mono m-0">Duração Estimada: {lesson.duracao || '45 min'}</p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <div className="flex items-center rounded-lg border border-gray-150 dark:border-ink-750">
                              <button
                                type="button"
                                onClick={() => handleMoveLesson(idx, 'up')}
                                disabled={!canMove(idx, 'up', lessons.length)}
                                aria-label={moveLabel(lesson.titulo, 'up')}
                                className="p-1.5 text-muted-strong transition-colors hover:text-ink-900 disabled:cursor-not-allowed disabled:opacity-30 dark:hover:text-cream-100"
                              >
                                <ArrowUp size={12} aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleMoveLesson(idx, 'down')}
                                disabled={!canMove(idx, 'down', lessons.length)}
                                aria-label={moveLabel(lesson.titulo, 'down')}
                                className="p-1.5 text-muted-strong transition-colors hover:text-ink-900 disabled:cursor-not-allowed disabled:opacity-30 dark:hover:text-cream-100"
                              >
                                <ArrowDown size={12} aria-hidden="true" />
                              </button>
                            </div>
                            <button
                              onClick={() => handleOpenLessonEditor(lesson)}
                              className="px-2.5 py-1.5 bg-cream-200 dark:bg-ink-800 hover:bg-gold-600 hover:text-slate-950 transition-all text-ink-900 dark:text-cream-100 rounded text-2xs font-mono font-bold uppercase border border-gray-150 dark:border-ink-750 flex items-center gap-1 cursor-pointer"
                            >
                              <Edit2 size={10} /> Editar
                            </button>
                            <button
                              onClick={() => handleDeleteLesson(lesson.id)}
                              className="px-2.5 py-1.5 bg-red-100/50 dark:bg-danger-700/10 hover:bg-red-500 hover:text-white dark:hover:bg-danger-700 transition-all text-red-700 rounded text-2xs font-mono font-bold uppercase border border-red-200/40 flex items-center gap-1 cursor-pointer"
                            >
                              <Trash2 size={10} /> Remover
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                // Individual Lesson Editor Sub-view (Constructor)
                <form onSubmit={handleSaveLesson} className="space-y-6 text-left">
                  <div className="flex items-center gap-2 border-b border-gray-100 dark:border-ink-800/40 pb-3">
                    <button
                      type="button"
                      onClick={() => setEditingLesson(null)}
                      className="p-1 hover:bg-cream-200 dark:hover:bg-ink-800 rounded text-muted-strong border-0 bg-transparent cursor-pointer"
                    >
                      <ArrowLeft size={16} />
                    </button>
                    <div>
                      <h4 className="font-serif font-semibold text-sm text-ink-900 dark:text-cream-100 m-0">
                        {editingLesson.id ? 'Editar Detalhes da Aula' : 'Construtor da Nova Aula'}
                      </h4>
                      <p className="text-2xs font-mono text-muted-strong uppercase tracking-wide">Vinculada à Especialização Ativa</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Left Column: Lesson fields */}
                    <div className="space-y-4">
                      <div className="space-y-1">
                        <label className="block text-xs ledger-eyebrow">Título da Aula</label>
                        <input
                          type="text"
                          value={lessonTitle}
                          onChange={(e) => setLessonTitle(e.target.value)}
                          placeholder="Ex: Noções Gerais sobre a Concessão de Blocos do Kwanza..."
                          required
                          className="w-full p-2.5 bg-cream-150 dark:bg-ink-950 border border-gray-250 dark:border-ink-850 text-ink-900 dark:text-cream-100 rounded-xl text-xs font-serif font-bold focus:border-gold-600"
                        />
                      </div>

                      {/* Rich Text Editor Simulation for Description */}
                      <div className="space-y-1">
                        <div className="flex justify-between items-center mb-1">
                          <label className="block text-xs ledger-eyebrow">Conteúdo de Descrição Rich Text</label>
                          <div className="flex items-center gap-1 bg-cream-200 dark:bg-ink-950 border border-gray-200 dark:border-ink-850 rounded p-1">
                            <button
                              type="button"
                              onClick={() => insertTextMarkup('**', '**')}
                              title="Negrito"
                              className="p-1 hover:bg-cream-250 dark:hover:bg-ink-850 text-muted-strong dark:text-cream-100 rounded border-0 bg-transparent cursor-pointer"
                            >
                              <Bold size={11} />
                            </button>
                            <button
                              type="button"
                              onClick={() => insertTextMarkup('*', '*')}
                              title="Itálico"
                              className="p-1 hover:bg-cream-250 dark:hover:bg-ink-850 text-muted-strong dark:text-cream-100 rounded border-0 bg-transparent cursor-pointer"
                            >
                              <Italic size={11} />
                            </button>
                            <button
                              type="button"
                              onClick={() => insertTextMarkup('\n- ', '')}
                              title="Lista com Marcadores"
                              className="p-1 hover:bg-cream-250 dark:hover:bg-ink-850 text-muted-strong dark:text-cream-100 rounded border-0 bg-transparent cursor-pointer"
                            >
                              <List size={11} />
                            </button>
                            <button
                              type="button"
                              onClick={() => insertTextMarkup('### ', '')}
                              title="Título H3"
                              className="p-1 hover:bg-cream-250 dark:hover:bg-ink-850 text-muted-strong dark:text-cream-100 rounded border-0 bg-transparent cursor-pointer"
                            >
                              <Heading size={11} />
                            </button>
                          </div>
                        </div>
                        <textarea
                          id="lesson-desc-editor"
                          rows={4}
                          value={lessonDesc}
                          onChange={(e) => setLessonDesc(e.target.value)}
                          placeholder="Escreva a descrição rica da aula usando markdown / texto estruturado..."
                          className="w-full p-2.5 bg-cream-150 dark:bg-ink-950 border border-gray-250 dark:border-ink-850 text-ink-900 dark:text-cream-100 rounded-xl text-xs focus:border-gold-600 resize-none font-sans leading-normal"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="block text-xs ledger-eyebrow">Duração Estimada</label>
                          <input
                            type="text"
                            value={lessonDuration}
                            onChange={(e) => setLessonDuration(e.target.value)}
                            placeholder="Ex: 1h 30min"
                            className="w-full p-2.5 bg-cream-150 dark:bg-ink-950 border border-gray-250 dark:border-ink-850 text-ink-900 dark:text-cream-100 rounded-xl text-xs focus:border-gold-600"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="block text-xs ledger-eyebrow">Início do acesso</label>
                          <input
                            type="datetime-local"
                            value={lessonStartsAt}
                            onChange={(e) => setLessonStartsAt(e.target.value)}
                            required={lessonStatus === 'PUBLISHED'}
                            className="w-full p-2.5 bg-cream-150 dark:bg-ink-950 border border-gray-250 dark:border-ink-850 text-ink-900 dark:text-cream-100 rounded-xl text-xs font-mono focus:border-gold-600"
                          />
                        </div>
                        <div className="space-y-1 col-span-2">
                          <label className="block text-xs ledger-eyebrow">Fim do acesso</label>
                          <input
                            type="datetime-local"
                            value={lessonEndsAt}
                            onChange={(e) => setLessonEndsAt(e.target.value)}
                            required={lessonStatus === 'PUBLISHED'}
                            className="w-full p-2.5 bg-cream-150 dark:bg-ink-950 border border-gray-250 dark:border-ink-850 text-ink-900 dark:text-cream-100 rounded-xl text-xs font-mono focus:border-gold-600"
                          />
                          <p className="text-2xs text-muted-strong m-0">Aulas publicadas ficam visíveis em “Minhas Aulas” apenas entre estes horários; depois seguem para o histórico do calendário.</p>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="flex justify-between items-center">
                          <label className="block text-xs ledger-eyebrow">Link do vídeo</label>
                          {cloudinaryWarning && (
                            <span className="text-2xs text-amber-500 font-mono font-semibold"><AlertCircle className="mr-1 inline" size={12}/>Use um link HTTP ou HTTPS válido</span>
                          )}
                        </div>
                        <input
                          type="text"
                          value={lessonVideo}
                          onChange={(e) => validateVideoUrl(e.target.value)}
                          placeholder="https://provedor.exemplo/video"
                          className="w-full p-2.5 bg-cream-150 dark:bg-ink-950 border border-gray-250 dark:border-ink-850 text-ink-900 dark:text-cream-100 rounded-xl text-xs focus:border-gold-600"
                        />
                        <p className="text-xs text-muted-strong italic">Use um link de vídeo disponível para os alunos durante a janela de acesso.</p>
                      </div>

                      {/* Targets Audience checklist */}
                      <div className="p-3.5 bg-cream-200 dark:bg-ink-950 rounded-xl border border-gray-200 dark:border-ink-850 space-y-3">
                        <span className="block text-xs ledger-eyebrow">Alunos Alvo</span>
                        <div className="flex gap-4 text-xs font-mono">
                          <label className="flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="radio"
                              name="targetType"
                              checked={targetType === 'ALL'}
                              onChange={() => setTargetType('ALL')}
                            />
                            Todos Matriculados
                          </label>
                          <label className="flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="radio"
                              name="targetType"
                              checked={targetType === 'SPECIFIC'}
                              onChange={() => setTargetType('SPECIFIC')}
                            />
                            Seleção Específica
                          </label>
                        </div>

                        {targetType === 'SPECIFIC' && (
                          <div className="pt-2 border-t border-gray-150 dark:border-ink-800/60 max-h-36 overflow-y-auto space-y-1.5">
                            {enrolledStudents.map(student => {
                              const isChecked = selectedTargetStudentIds.includes(student.id);
                              return (
                                <label key={student.id} className="flex items-center gap-2 p-1 text-xs select-none cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={isChecked}
                                    onChange={() => {
                                      setSelectedTargetStudentIds(prev =>
                                        prev.includes(student.id)
                                          ? prev.filter(id => id !== student.id)
                                          : [...prev, student.id]
                                      );
                                    }}
                                  />
                                  <span>{student.firstName} {student.lastName} ({student.email})</span>
                                </label>
                              );
                            })}
                            {enrolledStudents.length === 0 && (
                              <p className="text-xs text-muted-strong">Nenhum aluno matriculado neste curso para selecionar.</p>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Right Column: Quiz questions builder */}
                    <div className="space-y-4">
                      <div className="p-4 bg-cream-200 dark:bg-ink-950 rounded-2xl border border-gray-250 dark:border-ink-850 space-y-4">
                        <div className="flex justify-between items-center">
                          <span className="block text-xs font-mono text-gold-600 uppercase font-black tracking-widest">Questionário Integrado ({quizQuestions.length})</span>
                          <button
                            type="button"
                            onClick={() => setQuizQuestions((prev) => [...prev, emptyQuestion()])}
                            className="px-2.5 py-1 bg-ink-900 dark:bg-gold-600 text-cream-100 dark:text-slate-950 font-mono text-2xs font-bold uppercase rounded border-0 cursor-pointer"
                          >
                            + Pergunta
                          </button>
                        </div>

                        <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                          {quizQuestions.map((question, qIdx) => {
                            const problems = questionProblems(question);
                            const isPreviewing = previewQuestion === qIdx;

                            // Cópias, não mutações: `updated[qIdx].question = …`
                            // alterava o objecto que já estava no estado e o React
                            // não tinha como saber que algo mudou.
                            const patch = (changes: Partial<QuizQuestion>) =>
                              setQuizQuestions((prev) =>
                                prev.map((item, index) => (index === qIdx ? { ...item, ...changes } : item)),
                              );

                            return (
                              <div
                                key={qIdx}
                                className="relative space-y-2 rounded-xl border border-gray-200 bg-cream-100 p-3 text-left dark:border-ink-800 dark:bg-ink-900"
                              >
                                <button
                                  type="button"
                                  onClick={() => {
                                    setQuizQuestions((prev) => prev.filter((_, idx) => idx !== qIdx));
                                    setPreviewQuestion(null);
                                  }}
                                  aria-label={`Remover a pergunta ${qIdx + 1}`}
                                  className="absolute top-2 right-2 cursor-pointer border-0 bg-transparent p-1 text-danger-700 hover:text-red-700"
                                >
                                  <Trash2 size={12} aria-hidden="true" />
                                </button>

                                {isPreviewing ? (
                                  <QuizQuestionCard
                                    question={question}
                                    index={qIdx}
                                    total={quizQuestions.length}
                                    mode="preview"
                                  />
                                ) : (
                                  <>
                                    <div className="space-y-1">
                                      <span className="block font-mono text-2xs uppercase text-muted-strong">
                                        Pergunta #{qIdx + 1}
                                      </span>
                                      <input
                                        type="text"
                                        value={question.question}
                                        onChange={(e) => patch({ question: e.target.value })}
                                        className="w-full rounded-lg border border-gray-250 bg-cream-200 p-2 text-xs dark:border-ink-850 dark:bg-ink-950"
                                        placeholder="Enunciado da pergunta…"
                                        aria-label={`Enunciado da pergunta ${qIdx + 1}`}
                                      />
                                    </div>

                                    <div className="space-y-1.5">
                                      <span className="block font-mono text-2xs uppercase text-muted-strong">
                                        Opções — marque a certa
                                      </span>
                                      {question.options.map((option, oIdx) => (
                                        <div key={oIdx} className="flex items-center gap-2">
                                          <input
                                            type="radio"
                                            name={`correct-${qIdx}`}
                                            checked={question.correctAnswer === oIdx}
                                            onChange={() => patch({ correctAnswer: oIdx })}
                                            aria-label={`Opção ${oIdx + 1} é a resposta certa`}
                                          />
                                          <input
                                            type="text"
                                            value={option}
                                            onChange={(e) =>
                                              patch({
                                                options: question.options.map((item, index) =>
                                                  index === oIdx ? e.target.value : item,
                                                ),
                                              })
                                            }
                                            className="flex-grow rounded border border-gray-200 bg-cream-200 px-2 py-1 text-2xs dark:border-ink-850 dark:bg-ink-950"
                                            placeholder={`Opção ${oIdx + 1}`}
                                            aria-label={`Texto da opção ${oIdx + 1}`}
                                          />
                                        </div>
                                      ))}
                                    </div>
                                  </>
                                )}

                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="space-y-0.5">
                                    {problems.map((problem) => (
                                      <p key={problem} className="m-0 text-2xs text-danger-700">
                                        {PROBLEM_TEXT[problem]}
                                      </p>
                                    ))}
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => setPreviewQuestion(isPreviewing ? null : qIdx)}
                                    className="rounded border border-gray-250 px-2 py-1 font-mono text-2xs font-bold uppercase text-muted-strong hover:border-accent hover:text-accent dark:border-ink-750"
                                    aria-pressed={isPreviewing}
                                  >
                                    {isPreviewing ? 'Voltar a editar' : 'Ver como o aluno'}
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                          {quizQuestions.length === 0 && (
                            <p className="text-xs text-muted-strong text-center py-6">Este quiz ainda não possui perguntas. Adicione uma pergunta para disponibilizá-lo na aula.</p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Actions footer inside builder */}
                  <div className="flex justify-between items-center pt-4 border-t border-gray-150 dark:border-ink-800/60">
                    <div className="flex items-center gap-2">
                      <span className="text-xs ledger-eyebrow">Estado:</span>
                      <select
                        value={lessonStatus}
                        onChange={(e: any) => setLessonStatus(e.target.value)}
                        className="px-3 py-1 bg-cream-150 dark:bg-ink-950 border border-gray-250 dark:border-ink-850 text-2xs font-mono font-bold uppercase rounded-xl text-current"
                      >
                        <option value="DRAFT">Rascunho</option>
                        <option value="PUBLISHED">Publicada</option>
                      </select>
                    </div>

                    <div className="flex items-center gap-3">
                      <AutosaveHint state={autosave.state} />
                      <button
                        type="button"
                        onClick={() => setEditingLesson(null)}
                        className="px-4 py-2 border border-gray-250 dark:border-ink-750 text-xs font-mono font-bold rounded-xl hover:bg-cream-250 dark:hover:bg-ink-800 text-muted-strong dark:text-cream-100 uppercase transition-all cursor-pointer bg-transparent"
                      >
                        Cancelar
                      </button>
                      <button
                        type="submit"
                        disabled={isSaving}
                        className="px-5 py-2 bg-ink-900 dark:bg-gold-600 text-cream-100 dark:text-slate-950 hover:bg-gold-600 rounded-xl text-xs font-mono font-bold uppercase flex items-center gap-1 cursor-pointer border-0 shadow-sm"
                      >
                        {isSaving ? <Loader2 className="animate-spin" size={12} /> : <Save size={12} />}
                        Salvar Aula
                      </button>
                    </div>
                  </div>
                </form>
              )}
            </div>
          )}

          {activeTab === 'materials' && (
            <form onSubmit={handleMaterialUpload} className="mx-auto max-w-2xl space-y-5 text-left">
              <div><span className="text-xs ledger-eyebrow">Biblioteca privada</span><h4 className="mt-1 font-serif text-lg font-semibold text-ink-900 dark:text-cream-100">Adicionar material à aula</h4><p className="mt-1 text-xs text-muted-strong">O aluno recebe URL temporária apenas quando estiver matriculado e a aula estiver na janela de acesso.</p></div>
              <label className="block text-xs font-semibold text-ink-900 dark:text-cream-100">Aula<select value={materialLessonId} onChange={(event) => setMaterialLessonId(event.target.value)} className="mt-2 min-h-11 w-full rounded-xl border border-gray-250 bg-cream-200 px-3 dark:border-ink-800 dark:bg-ink-950 dark:text-cream-100">{lessons.map((lesson) => <option key={lesson.id} value={lesson.id}>{lesson.titulo}</option>)}</select></label>
              <label className="block text-xs font-semibold text-ink-900 dark:text-cream-100">Título do material<input required value={materialTitle} onChange={(event) => setMaterialTitle(event.target.value)} className="mt-2 min-h-11 w-full rounded-xl border border-gray-250 bg-cream-200 px-3 dark:border-ink-800 dark:bg-ink-950 dark:text-cream-100" placeholder="Ex.: Guia de revisão" /></label>
              <label className="block text-xs font-semibold text-ink-900 dark:text-cream-100">Ficheiro<input required type="file" onChange={(event) => setMaterialFile(event.target.files?.[0] || null)} className="mt-2 block w-full text-sm" /></label>
              <button disabled={uploadingMaterial || !lessons.length} className="min-h-11 rounded-xl bg-ink-900 px-5 text-xs font-mono font-bold uppercase text-white hover:bg-gold-600 hover:text-ink-900 disabled:opacity-50 dark:bg-gold-600 dark:text-ink-900">{uploadingMaterial ? 'A enviar…' : 'Enviar material privado'}</button>
            </form>
          )}

          {/* TAB 3: STUDENTS MANAGEMENT */}
          {activeTab === 'students' && courseId && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <div>
                  <h4 className="font-serif font-semibold text-sm text-ink-900 dark:text-cream-100 m-0">Lista de Alunos Matriculados</h4>
                  <p className="text-xs text-muted-strong mt-0.5">Utilizadores com privilégios de visualização curricular ativa e notas anexas.</p>
                </div>
                <button
                  onClick={() => setShowStudentSelector(true)}
                  className="px-3.5 py-1.5 bg-ink-900 dark:bg-gold-600 text-cream-100 dark:text-slate-950 hover:bg-gold-600 rounded-xl text-2xs font-mono font-bold uppercase transition-all flex items-center gap-1.5 border-0 cursor-pointer"
                >
                  <Plus size={12} /> Matricular Alunos
                </button>
              </div>

              {loadingStudents ? (
                <div className="py-12 flex flex-col items-center justify-center space-y-2">
                  <Loader2 className="animate-spin text-gold-600" size={24} />
                  <span className="text-xs font-mono text-muted-strong">Consultando lista de matrículas...</span>
                </div>
              ) : enrolledStudents.length === 0 ? (
                <div className="py-12 text-center text-xs font-mono text-muted-strong border border-dashed border-gray-250 dark:border-ink-800/60 rounded-2xl">
                  Ainda não há alunos matriculados neste curso. Use a ação acima para adicionar alunos.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {enrolledStudents.map(student => (
                    <div
                      key={student.id}
                      className="p-4 bg-cream-150 dark:bg-ink-950/20 border border-gray-200 dark:border-ink-850 rounded-2xl flex justify-between items-center text-left"
                    >
                      <div className="flex items-center gap-3">
                        <img
                          src={student.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=256'}
                          alt={student.firstName}
                          className="w-10 h-10 rounded-full border border-gray-200 dark:border-ink-800 object-cover"
                          referrerPolicy="no-referrer"
                        />
                        <div>
                          <h5 className="font-semibold block text-xs text-ink-900 dark:text-cream-100 m-0">
                            {student.firstName} {student.lastName}
                          </h5>
                          <span className="text-xs text-muted-strong dark:text-cream-200/75 block">{student.email}</span>
                        </div>
                      </div>
                      <button
                        onClick={() => handleRemoveStudent(student.id)}
                        className="p-2 text-danger-700 hover:text-red-700 hover:bg-red-50/10 rounded-lg transition-colors border-0 bg-transparent cursor-pointer"
                        title="Anular Matrícula"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

        </div>

        {/* Modal Overlay / Student Selector Portal */}
        {showStudentSelector && (
          <StudentSelector
            courseId={courseId || ''}
            alreadyEnrolledIds={enrolledStudents.map(s => s.id)}
            onEnroll={handleEnrollStudents}
            onClose={() => setShowStudentSelector(false)}
          />
        )}

        <ConfirmDialog
          open={Boolean(confirmation)}
          busy={isSaving}
          danger={confirmation?.kind !== 'discard-lesson'}
          title={confirmation?.kind === 'remove-student' ? 'Remover matrícula?' : confirmation?.kind === 'delete-lesson' ? 'Eliminar aula?' : 'Descartar edição da aula?'}
          description={confirmation?.kind === 'remove-student' ? 'O aluno perderá o acesso ao curso e aos materiais associados.' : confirmation?.kind === 'delete-lesson' ? 'Esta aula e os materiais vinculados serão removidos permanentemente.' : 'As alterações não guardadas da aula serão perdidas.'}
          confirmLabel={confirmation?.kind === 'remove-student' ? 'Remover matrícula' : confirmation?.kind === 'delete-lesson' ? 'Eliminar aula' : 'Descartar alterações'}
          onCancel={() => setConfirmation(null)}
          onConfirm={async () => {
            if (!confirmation) return;
            const action = confirmation;
            setConfirmation(null);
            if (action.kind === 'remove-student' && action.id) await removeStudentConfirmed(action.id);
            if (action.kind === 'delete-lesson' && action.id) await deleteLessonConfirmed(action.id);
            if (action.kind === 'discard-lesson') { setEditingLesson(null); setActiveTab((action.id || 'details') as typeof activeTab); }
          }}
        />

      </div>
    </div>
  );
}
