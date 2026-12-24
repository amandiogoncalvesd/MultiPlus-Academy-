import { Award, BarChart3, BookOpen, CalendarDays, LayoutDashboard, MessageSquare, PlusCircle, Settings, Users } from 'lucide-react';
import type { NavGroup } from '../dashboard/DashboardSidebar';

/** Destinos do painel do professor. `Mensagens` é página própria, fora do portal. */
export type InstructorTab =
  | 'dashboard'
  | 'cursos'
  | 'alunos'
  | 'avaliacoes'
  | 'academico'
  | 'certificados'
  | 'calendario'
  | 'relatorios'
  | 'conta'
  | 'configuracoes';

/** O rótulo da barra lateral e o título da página são a mesma frase. */
/** Separadores válidos do painel do professor (inclui o chat, que é separador). */
export const INSTRUCTOR_TAB_IDS: (InstructorTab | 'mensagens')[] = [
  'dashboard',
  'cursos',
  'alunos',
  'avaliacoes',
  'academico',
  'certificados',
  'calendario',
  'relatorios',
  'mensagens',
  'conta',
  'configuracoes',
];

export const INSTRUCTOR_TAB_TITLES: Record<InstructorTab | 'messages', string> = {
  dashboard: 'Visão geral',
  cursos: 'Meus cursos',
  alunos: 'Meus alunos',
  avaliacoes: 'Avaliações',
  academico: 'Turma e avaliação',
  certificados: 'Certificados',
  calendario: 'Agenda lectiva',
  relatorios: 'Progresso',
  messages: 'Mensagens',
  conta: 'A minha conta',
  configuracoes: 'Preferências',
};

export function instructorNav(): NavGroup[] {
  return [
    {
      label: 'Leccionar',
      items: [
        { id: 'dashboard', label: 'Visão geral', icon: LayoutDashboard },
        { id: 'cursos', label: 'Meus cursos', icon: BookOpen },
        { id: 'calendario', label: 'Agenda lectiva', icon: CalendarDays },
      ],
    },
    {
      label: 'Turma',
      items: [
        { id: 'alunos', label: 'Meus alunos', icon: Users },
        { id: 'avaliacoes', label: 'Avaliações', icon: BarChart3 },
        { id: 'academico', label: 'Turma e avaliação', icon: CalendarDays },
        { id: 'certificados', label: 'Certificados', icon: Award },
        { id: 'relatorios', label: 'Progresso', icon: BarChart3 },
      ],
    },
    {
      label: 'Sistema',
      items: [
        { id: 'messages', label: 'Mensagens', icon: MessageSquare },
        { id: 'configuracoes', label: 'Preferências', icon: Settings },
      ],
    },
  ];
}
