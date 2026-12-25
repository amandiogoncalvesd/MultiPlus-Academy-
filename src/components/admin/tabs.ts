import { Activity, BarChart3, Bell, BookOpen, CalendarDays, FileCheck2, Inbox, MessageSquare, Network, Settings, Users } from 'lucide-react';
import type { NavGroup } from '../dashboard/DashboardSidebar';

/** Destinos do painel de administração — o chat incluído, dentro do andaime. */
export type AdminTab =
  | 'dashboard'
  | 'utilizadores'
  | 'atividade'
  | 'candidaturas'
  | 'cursos'
  | 'estrutura'
  | 'certificados'
  | 'mensagens'
  | 'notificacoes'
  | 'auditoria'
  | 'integracoes'
  | 'conta'
  | 'configuracoes';

/** Separadores válidos — usado para validar o `?tab=` do endereço. */
export const ADMIN_TAB_IDS: AdminTab[] = [
  'dashboard',
  'utilizadores',
  'atividade',
  'candidaturas',
  'cursos',
  'estrutura',
  'certificados',
  'mensagens',
  'notificacoes',
  'auditoria',
  'integracoes',
  'conta',
  'configuracoes',
];

/** O rótulo da barra lateral e o título da página são a mesma frase. */
export const ADMIN_TAB_TITLES: Record<AdminTab, string> = {
  dashboard: 'Visão geral',
  utilizadores: 'Utilizadores',
  atividade: 'Actividade',
  candidaturas: 'Candidaturas',
  cursos: 'Cursos',
  estrutura: 'Estrutura académica',
  certificados: 'Certificados',
  mensagens: 'Mensagens',
  notificacoes: 'Avisos',
  auditoria: 'Histórico',
  integracoes: 'Integrações',
  conta: 'A minha conta',
  configuracoes: 'Configurações',
};

export function adminNav(pendingApplications: number): NavGroup[] {
  return [
    {
      label: 'Pessoas',
      items: [
        { id: 'utilizadores', label: 'Utilizadores', icon: Users },
        { id: 'atividade', label: 'Actividade', icon: BarChart3 },
        { id: 'candidaturas', label: 'Candidaturas', icon: Inbox, badge: pendingApplications },
      ],
    },
    {
      label: 'Academia',
      items: [
        { id: 'dashboard', label: 'Visão geral', icon: Activity },
        { id: 'cursos', label: 'Cursos', icon: BookOpen },
        { id: 'estrutura', label: 'Estrutura académica', icon: CalendarDays },
        { id: 'certificados', label: 'Certificados', icon: FileCheck2 },
      ],
    },
    {
      label: 'Comunicação',
      items: [
        { id: 'mensagens', label: 'Mensagens', icon: MessageSquare },
        { id: 'notificacoes', label: 'Avisos', icon: Bell },
      ],
    },
    {
      label: 'Sistema',
      items: [
        { id: 'auditoria', label: 'Histórico', icon: Activity },
        { id: 'integracoes', label: 'Integrações', icon: Network },
        { id: 'configuracoes', label: 'Configurações', icon: Settings },
      ],
    },
  ];
}
