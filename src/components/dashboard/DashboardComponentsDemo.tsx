import React from 'react';
import DashboardProfileCard from './DashboardProfileCard';
import StatusDot from './StatusDot';
import NotificationBadge from './NotificationBadge';
import MessageButton from './MessageButton';
import DashboardShell from './DashboardShell';
import DashboardMetrics from './DashboardMetrics';
import DashboardTable from './DashboardTable';
import { Bell, Award, CheckCircle2, Clock, GraduationCap, TrendingUp, BookOpen, ShieldCheck, FileCheck2 } from 'lucide-react';
import { SweepButton } from '../ui/SweepButton';
import { BarRevealButton } from '../ui/BarRevealButton';
import { TrackedButton } from '../ui/TrackedButton';

export default function DashboardComponentsDemo() {
  return (
    <DashboardShell
      sidebar={<div className="p-4 text-xs text-muted-strong">Sidebar placeholder</div>}
      topbar={<div className="h-16 bg-cream-200 dark:bg-ink-950 px-6 flex items-center text-xs text-muted-strong">Topbar placeholder</div>}
    >
      <div className="space-y-8 max-w-6xl mx-auto">
        {/* Galeria das peças importadas: ficam todas no mesmo sítio para se
            poderem comparar e experimentar o hover antes de as usar. */}
        <section>
          <h2 className="font-serif text-2xl font-semibold text-ink-900 dark:text-white mb-2">Botões importados</h2>
          <p className="text-xs text-muted-strong mb-4">
            Três peças do Uiverse, com o vestido da origem. Não seguem a paleta da casa — é
            deliberado. Documentado em DESIGN.md.
          </p>

          <div className="flex flex-wrap items-center gap-6">
            <div className="space-y-2">
              <p className="font-mono text-2xs font-bold uppercase tracking-wide text-muted-strong">
                SweepButton
              </p>
              <SweepButton>Pedir</SweepButton>
            </div>

            <div className="space-y-2">
              <p className="font-mono text-2xs font-bold uppercase tracking-wide text-muted-strong">
                TrackedButton
              </p>
              <TrackedButton>Inscrever-me</TrackedButton>
            </div>

            {/* A barra branca precisa de fundo escuro: sobre papel o texto
                seria branco sobre branco até ao hover. */}
            <div className="space-y-2">
              <p className="font-mono text-2xs font-bold uppercase tracking-wide text-muted-strong">
                BarRevealButton
              </p>
              <div className="rounded-xl bg-ink-900 px-6 py-5">
                <BarRevealButton className="mp-barfill--fit">Ver programas</BarRevealButton>
              </div>
            </div>
          </div>
        </section>

        <section>
          <h2 className="font-serif text-2xl font-semibold text-ink-900 dark:text-white mb-2">Perfil Reutilizável</h2>
          <p className="text-xs text-muted-strong mb-4">DashboardProfileCard — avatar circular sem anel direto, status separado, nome + função</p>
          <DashboardProfileCard
            data={{ firstName: 'Formadora', lastName: 'S. M.', avatarUrl: '/brand/multiplus-symbol.png', roleLabel: 'Formadora · Huambo', subtitle: 'MultiPlus Academy LMS' }}
            size="lg"
            showSubtitle
            showEmail={false}
          />
        </section>

        <section className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="space-y-4">
            <h3 className="font-serif text-xl font-bold text-ink-900 dark:text-white">Status Dot</h3>
            <div className="flex gap-4 items-center">
              <StatusDot status="online" label="Online" />
              <StatusDot status="typing" label="A escrever" />
              <StatusDot status="offline" label="Offline" />
              <StatusDot status="away" label="Ausente" />
            </div>
          </div>
          <div className="space-y-4">
            <h3 className="font-serif text-xl font-bold text-ink-900 dark:text-white">Notificações & Mensagens</h3>
            <div className="flex gap-4 items-center">
              <NotificationBadge count={3} icon="bell" ariaLabel="3 avisos" />
              <NotificationBadge count={12} maxDisplay={9} icon="message" ariaLabel="12 mensagens" />
              <MessageButton unreadCount={3} onClick={() => {}} ariaLabel="Abrir mensagens" />
            </div>
          </div>
        </section>

        <DashboardMetrics
          title="Visão Institucional"
          subtitle="Dados consolidados do painel administrativo — 46 tabelas, 15 migrações, 5 funções"
          metrics={[
            { label: 'Tabelas', value: 46, detail: 'Com RLS ativo', icon: <BookOpen size={14} /> },
            { label: 'Migrações', value: 15, detail: 'Todas aplicadas', icon: <ShieldCheck size={14} /> },
            { label: 'Edge Functions', value: 5, detail: '4 ativas + 1 nova', icon: <Award size={14} /> },
            { label: 'Candidaturas', value: 4, detail: 'Pendente no painel', icon: <Clock size={14} /> },
          ]}
          columns={4}
        />

        <DashboardTable
          title="Candidaturas Recentes"
          subtitle="Amostra da tabela applications — 2 registros visíveis no painel administrativo"
          columns={[
            { key: 'nome_completo', label: 'Candidato', width: '30%' },
            { key: 'email', label: 'Email', width: '25%' },
            { key: 'modalidade', label: 'Modalidade', width: '15%' },
            { key: 'status', label: 'Estado', width: '10%', render: (row: any) => <span className="font-mono text-xs font-bold uppercase tracking-wide text-amber-600">{row.status}</span> },
          ]}
          data={[
            { nome_completo: 'Teste Automação Arena', email: 'teste.arena@exemplo.ao', modalidade: 'Online Completo', status: 'PENDING' },
            { nome_completo: 'Teste Automação Arena', email: 'teste.arena@exemplo.ao', modalidade: 'Online Completo', status: 'CONTACTED' },
          ]}
        />
      </div>
    </DashboardShell>
  );
}
