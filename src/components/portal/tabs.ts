import { Award, Bell, BookOpen, CalendarDays, ClipboardCheck, FileText, GraduationCap, LayoutDashboard, MessageSquare, TrendingUp } from 'lucide-react';
import type { NavGroup } from '../dashboard/DashboardSidebar';
import type { StudentTab } from './StudentBottomNav';

/** O rótulo da barra lateral e o título da topbar são a mesma frase. */
/** Separadores válidos do painel do aluno — usado para validar o `?tab=` do endereço. */
export const STUDENT_TAB_IDS: StudentTab[] = [
  'dashboard',
  'courses',
  'calendar',
  'materials',
  'tasks',
  'grades',
  'academic',
  'messages',
  'certificates',
  'progress',
  'notifications',
  'conta',
  'settings',
];

export const STUDENT_TAB_TITLES: Record<StudentTab, string> = {
  dashboard: 'Início',
  courses: 'Aulas e cursos',
  calendar: 'Agenda',
  materials: 'Materiais',
  tasks: 'Tarefas',
  grades: 'Notas',
  academic: 'Percurso académico',
  messages: 'Mensagens',
  certificates: 'Certificados',
  progress: 'Progresso',
  notifications: 'Avisos',
  conta: 'A minha conta',
  settings: 'Preferências',
};

/**
 * A navegação do aluno: sete destinos de trabalho, agrupados por tarefa.
 *
 * `conta` e `settings` não entram na barra lateral — «A minha conta» vive no menu
 * do canto e as preferências são uma página só. O que não se usa todas as
 * semanas não merece um degrau na navegação principal.
 */
export function studentNav(): NavGroup[] {
  return [
    {
      label: 'Estudar',
      items: [
        { id: 'dashboard', label: 'Início', icon: LayoutDashboard },
        { id: 'courses', label: 'Aulas', icon: BookOpen },
        { id: 'materials', label: 'Materiais', icon: FileText },
        { id: 'calendar', label: 'Agenda', icon: CalendarDays },
      ],
    },
    {
      label: 'Percurso',
      items: [
        { id: 'tasks', label: 'Tarefas', icon: ClipboardCheck },
        { id: 'grades', label: 'Notas', icon: GraduationCap },
        { id: 'progress', label: 'Progresso', icon: TrendingUp },
        { id: 'certificates', label: 'Certificados', icon: Award },
      ],
    },
    {
      label: 'Apoio',
      items: [
        { id: 'messages', label: 'Mensagens', icon: MessageSquare },
        { id: 'notifications', label: 'Avisos', icon: Bell },
      ],
    },
  ];
}
