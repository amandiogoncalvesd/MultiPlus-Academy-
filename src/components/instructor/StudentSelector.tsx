import React, { useCallback, useRef, useState, useEffect } from 'react';
import { Search, Check, UserPlus, X, Loader2 } from 'lucide-react';
import { enrollmentService } from '../../services/supabase/enrollmentService';
import { useDialog } from '../../hooks/useDialog';

interface StudentSelectorProps {
  courseId: string;
  alreadyEnrolledIds: string[];
  onEnroll: (studentIds: string[]) => Promise<void>;
  onClose: () => void;
}

export default function StudentSelector({
  courseId,
  alreadyEnrolledIds = [],
  onEnroll,
  onClose
}: StudentSelectorProps) {
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  useDialog(true, onClose, panelRef);

  // `alreadyEnrolledIds` chega como array novo a cada render do pai; a chave
  // estável evita recarregar a lista a cada pintura.
  const enrolledKey = alreadyEnrolledIds.join(',');

  const loadAllStudents = useCallback(async () => {
    try {
      setLoading(true);
      const allStudents = await enrollmentService.getEnrollmentCandidates(courseId);
      // Filter out already enrolled students
      const nonEnrolled = allStudents.filter(
        student => !alreadyEnrolledIds.includes(student.id)
      );
      setStudents(nonEnrolled);
    } catch (err) {
      console.error('Error loading students in selector:', err);
    } finally {
      setLoading(false);
    }
  }, [courseId, alreadyEnrolledIds]);

  useEffect(() => {
    void loadAllStudents();
  }, [loadAllStudents, enrolledKey]);

  const handleToggleSelect = (studentId: string) => {
    setSelectedIds(prev => 
      prev.includes(studentId)
        ? prev.filter(id => id !== studentId)
        : [...prev, studentId]
    );
  };

  const handleSelectAll = () => {
    const filtered = getFilteredStudents();
    const filteredIds = filtered.map(s => s.id);
    const allSelected = filteredIds.every(id => selectedIds.includes(id));

    if (allSelected) {
      // Deselect all filtered
      setSelectedIds(prev => prev.filter(id => !filteredIds.includes(id)));
    } else {
      // Select all filtered
      setSelectedIds(prev => {
        const union = new Set([...prev, ...filteredIds]);
        return Array.from(union);
      });
    }
  };

  const getFilteredStudents = () => {
    return students.filter(student => {
      const search = searchQuery.toLowerCase();
      const fullName = `${student.firstName} ${student.lastName}`.toLowerCase();
      return fullName.includes(search) || student.email.toLowerCase().includes(search);
    });
  };

  const handleSubmit = async () => {
    if (selectedIds.length === 0) return;
    try {
      setIsSubmitting(true);
      await onEnroll(selectedIds);
      setSelectedIds([]);
    } catch (err) {
      console.error('Error in multi enroll submission:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredStudents = getFilteredStudents();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-950/60 p-4">
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="student-selector-title"
        tabIndex={-1}
        className="relative flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-cream-250 bg-cream-100 shadow-2xl dark:border-ink-800 dark:bg-ink-900"
      >
        <div className="flex items-center justify-between border-b border-cream-250 bg-cream-200/70 p-5 dark:border-ink-800 dark:bg-ink-950/40">
          <div>
            <h2 id="student-selector-title" className="m-0 font-serif text-base font-semibold text-ink-900 dark:text-cream-100">Matricular alunos</h2>
            <p className="mt-0.5 text-sm text-muted-strong">Marque os alunos que devem entrar nesta turma.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-muted-strong transition-colors hover:bg-cream-250 hover:text-ink-900 dark:hover:bg-ink-800 dark:hover:text-cream-100"
            aria-label="Fechar"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        {/* Search Input */}
        <div className="p-4 border-b border-gray-100 dark:border-ink-800/40 flex gap-2 relative z-10">
          <div className="relative flex-grow">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-strong" aria-hidden="true" />
            <input
              type="text"
              placeholder="Procurar por nome ou e-mail"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Procurar aluno"
              className="w-full rounded-lg border border-cream-250 bg-white py-2 pl-9 pr-4 text-sm text-ink-900 placeholder:text-muted-strong dark:border-ink-750 dark:bg-ink-800 dark:text-cream-100"
            />
          </div>
          {filteredStudents.length > 0 && (
            <button type="button"
              onClick={handleSelectAll}
              className="px-3 py-2 border border-gray-250 dark:border-ink-750 text-xs font-mono font-bold rounded-xl hover:bg-cream-250 dark:hover:bg-ink-800 text-muted-strong dark:text-cream-100 transition-colors uppercase cursor-pointer bg-transparent"
            >
              {filteredStudents.every(s => selectedIds.includes(s.id)) ? 'Desmarcar' : 'Selecionar Todos'}
            </button>
          )}
        </div>

        {/* Student List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2 relative z-10">
          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center space-y-2">
              <Loader2 className="animate-spin text-gold-600" size={24} />
              <span className="text-xs font-mono text-muted-strong">Consultando perfis de alunos...</span>
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className="py-12 text-center text-xs font-mono text-muted-strong dark:text-cream-200/40 border border-dashed border-gray-250 dark:border-ink-800/60 rounded-2xl">
              {students.length === 0 
                ? 'Todos os alunos elegíveis já estão matriculados.' 
                : 'Nenhum aluno correspondente à sua pesquisa.'}
            </div>
          ) : (
            filteredStudents.map(student => {
              const isSelected = selectedIds.includes(student.id);
              return (
                <div
                  key={student.id}
                  onClick={() => handleToggleSelect(student.id)}
                  className={`p-3 rounded-2xl border flex items-center justify-between cursor-pointer transition-all ${
                    isSelected 
                      ? 'border-gold-600 dark:border-gold-500 bg-ink-900/5 dark:bg-gold-600/5 shadow-xs' 
                      : 'border-gray-150 dark:border-ink-800/80 bg-cream-100 dark:bg-ink-900 hover:bg-cream-200 dark:hover:bg-ink-850'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={student.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=256'}
                      alt={student.firstName}
                      className="w-8 h-8 rounded-full object-cover"
                    />
                    <div className="text-left">
                      <span className="font-semibold block text-xs text-ink-900 dark:text-cream-100">
                        {student.firstName} {student.lastName}
                      </span>
                      <span className="text-xs text-muted-strong dark:text-cream-200/75 block">{student.email}</span>
                    </div>
                  </div>
                  
                  <div className={`w-5 h-5 rounded-lg border flex items-center justify-center transition-all ${
                    isSelected 
                      ? 'bg-gold-600 border-gold-600 dark:border-gold-500 text-ink-900' 
                      : 'border-gray-300 dark:border-ink-750 bg-cream-100 dark:bg-ink-900'
                  }`}>
                    {isSelected && <Check size={12} strokeWidth={3} className="text-ink-900" />}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer actions */}
        <div className="p-4 border-t border-gray-150 dark:border-ink-800/60 bg-cream-200 dark:bg-ink-950/40 flex justify-between items-center relative z-10">
          <span className="text-xs font-mono text-muted-strong dark:text-cream-200/75 uppercase">
            {selectedIds.length} selecionado(s)
          </span>
          <div className="flex gap-2">
            <button type="button"
              onClick={onClose}
              className="px-4 py-2 border border-gray-250 dark:border-ink-750 text-xs font-mono font-bold rounded-xl hover:bg-cream-250 dark:hover:bg-ink-800 text-muted-strong dark:text-cream-100 transition-colors uppercase cursor-pointer bg-transparent"
            >
              Cancelar
            </button>
            <button type="button"
              onClick={handleSubmit}
              disabled={selectedIds.length === 0 || isSubmitting}
              className={`px-4 py-2 bg-gold-600 text-ink-900 text-xs font-mono font-bold rounded-xl transition-all flex items-center gap-1.5 uppercase cursor-pointer border-0 shadow-sm ${
                selectedIds.length === 0 || isSubmitting
                  ? 'opacity-40 cursor-not-allowed'
                  : 'hover:bg-gold-600'
              }`}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="animate-spin" size={12} />
                  <span>Matriculando...</span>
                </>
              ) : (
                <>
                  <UserPlus size={12} />
                  <span>Matricular Alunos</span>
                </>
              )}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
