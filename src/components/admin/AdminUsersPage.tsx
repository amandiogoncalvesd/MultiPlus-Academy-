import {
  Dispatch,
  FormEvent,
  ReactNode,
  SetStateAction,
  Suspense,
  lazy,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ChevronRight,
  Eye,
  KeyRound,
  Mail,
  Phone,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  Users,
  UserX,
  X,
} from 'lucide-react';
import { UserRole } from '../../types';
import { invokeFunction } from '../../lib/supabase/invoke';
import { useToast } from '../ui/Toast';
import ConfirmDialog from './ConfirmDialog';
import DashboardTable from '../dashboard/DashboardTable';
import { useDialog } from '../../hooks/useDialog';
import { SYSTEM_DEFAULT_PASSWORD, DEFAULT_PASSWORD_HINT } from '../../config/account';
import type { AdminUser } from './types';
// A ficha puxa gráficos; carregá-la só quando alguém abre um utilizador evita
// que o diretório inteiro pague esse peso ao abrir.
const UserRecordDialog = lazy(() => import('./UserRecordDialog'));
import { analyticsService } from '../../services/supabase/analyticsService';
import {
  describeAnalyticsError,
  formatDuration,
  formatRelative,
  type UserActivityRow,
} from '../../lib/admin/insights';

type StatusFilter = 'ALL' | 'ACTIVE' | 'SUSPENDED' | 'INACTIVE';

interface Props {
  users: AdminUser[];
  onRefresh: () => Promise<void> | void;
  /** Dados de uma candidatura usados para pré-preencher a criação de utilizador. */
  prefill?: { name: string; email: string; phone: string } | null;
  onPrefillConsumed?: () => void;
}

interface CreateForm {
  name: string;
  email: string;
  phone: string;
  bio: string;
  password: string;
  role: UserRole;
}

const roleLabel: Record<UserRole, string> = {
  ALUNO: 'Aluno',
  PROFESSOR: 'Professor',
  ADMIN: 'Administrador',
};

const initials = (user: AdminUser) =>
  `${user.firstName?.[0] || ''}${user.lastName?.[0] || ''}`.toUpperCase() || 'U';

const emptyForm = (): CreateForm => ({
  name: '',
  email: '',
  phone: '',
  bio: '',
  password: SYSTEM_DEFAULT_PASSWORD,
  role: 'ALUNO',
});

export default function AdminUsersPage({
  users,
  onRefresh,
  prefill = null,
  onPrefillConsumed,
}: Props) {
  const toast = useToast();
  const [query, setQuery] = useState('');
  const [role, setRole] = useState<'ALL' | UserRole>('ALL');
  const [status, setStatus] = useState<StatusFilter>('ALL');
  const [showCreate, setShowCreate] = useState(false);
  const [selected, setSelected] = useState<AdminUser | null>(null);
  const [pending, setPending] = useState<AdminUser | null>(null);
  const [toDelete, setToDelete] = useState<AdminUser | null>(null);
  const [confirmAdmin, setConfirmAdmin] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState<CreateForm>(emptyForm);

  /**
   * Actividade por conta: sessões, páginas, aulas, tempo e último acesso.
   *
   * Vive separada dos utilizadores de propósito — se a função de análise
   * falhar (migração por aplicar, permissão), o diretório continua a
   * funcionar e a coluna mostra «—» com uma nota, em vez de o ecrã inteiro dar
   * erro por causa de um gráfico.
   */
  const [activity, setActivity] = useState<Map<string, UserActivityRow>>(new Map());
  const [activityStatus, setActivityStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [activityError, setActivityError] = useState('');
  const [period, setPeriod] = useState<7 | 30 | 90>(30);

  useEffect(() => {
    let active = true;
    setActivityStatus('loading');
    analyticsService
      .getUsersActivity(period)
      .then((rows) => {
        if (!active) return;
        setActivity(new Map(rows.map((row) => [row.userId, row])));
        setActivityStatus('ready');
        setActivityError('');
      })
      .catch((readError: unknown) => {
        if (!active) return;
        setActivityStatus('error');
        setActivityError(describeAnalyticsError(readError));
      });
    return () => {
      active = false;
    };
  }, [period, users]);

  useEffect(() => {
    if (!prefill) return;
    setForm((current) => ({
      ...current,
      name: prefill.name,
      email: prefill.email,
      phone: prefill.phone,
      role: 'ALUNO',
    }));
    setShowCreate(true);
    onPrefillConsumed?.();
    // Só reage a uma candidatura nova; `onPrefillConsumed` não é dependência útil.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefill]);

  const effectiveQuery = query.trim().toLowerCase();
  const rows = useMemo(
    () =>
      users.filter(
        (user) =>
          (role === 'ALL' || user.role === role) &&
          (status === 'ALL' || user.status === status) &&
          `${user.firstName} ${user.lastName} ${user.email} ${user.phone || ''} ${user.bio || ''}`
            .toLowerCase()
            .includes(effectiveQuery),
      ),
    [users, role, status, effectiveQuery],
  );

  const counts = useMemo(
    () => ({
      active: users.filter((user) => user.status === 'ACTIVE').length,
      students: users.filter((user) => user.role === 'ALUNO').length,
      teachers: users.filter((user) => user.role === 'PROFESSOR').length,
      pendingPassword: users.filter((user) => user.mustChangePassword).length,
    }),
    [users],
  );

  const create = async () => {
    setBusy(true);
    try {
      const { error } = await invokeFunction('admin-users', {
        body: {
          action: 'create',
          email: form.email.trim(),
          password: form.password,
          nome_completo: form.name.trim(),
          telefone: form.phone.trim() || null,
          biografia: form.bio.trim() || null,
          role: form.role,
        },
      });
      if (error) throw error;
      toast.success(
        'Conta criada. Entregue a palavra-passe ao utilizador por canal seguro; ele troca-a no primeiro acesso.',
      );
      setShowCreate(false);
      setConfirmAdmin(false);
      setForm(emptyForm());
      await onRefresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Erro ao criar a conta.');
    } finally {
      setBusy(false);
    }
  };

  /** Criar um ADMIN dá poderes totais: pede uma segunda confirmação. */
  const prepareCreate = (event: FormEvent) => {
    event.preventDefault();
    if (form.role === 'ADMIN') {
      setConfirmAdmin(true);
      return;
    }
    void create();
  };

  const toggle = async () => {
    if (!pending) return;
    setBusy(true);
    try {
      const next = pending.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
      const { error } = await invokeFunction('admin-users', {
        body: { action: 'update-status', id: pending.id, status: next },
      });
      if (error) throw error;
      toast.success(next === 'ACTIVE' ? 'Conta reactivada.' : 'Conta suspensa.');
      setPending(null);
      setSelected(null);
      await onRefresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Erro ao actualizar a conta.');
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!toDelete) return;
    setBusy(true);
    try {
      const { error } = await invokeFunction('admin-users', {
        body: { action: 'delete', id: toDelete.id },
      });
      if (error) throw error;
      toast.success('Conta apagada.');
      setToDelete(null);
      setSelected(null);
      await onRefresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Erro ao apagar a conta.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="admin-ledger mx-auto max-w-[1440px] space-y-5 text-left">
      <section className="ledger-panel p-5 sm:p-6">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <p className="ledger-eyebrow">Diretório da academia</p>
            <h1 className="mt-2 font-serif text-2xl font-semibold text-ink-900 dark:text-white">
              Utilizadores
            </h1>
            <p className="mt-2 max-w-prose text-sm text-muted-strong">
              Quem existe na academia e quem pode entrar. Cada pessoa edita o próprio perfil em «A
              minha conta».
            </p>
          </div>
          <button
            onClick={() => setShowCreate(true)}
            className="ledger-primary inline-flex items-center justify-center gap-2"
          >
            <Plus size={16} aria-hidden="true" />
            Criar utilizador
          </button>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Metric label="Com acesso" value={counts.active} detail={`de ${users.length} conta(s)`} />
          <Metric label="Alunos" value={counts.students} detail="Contas de aluno" />
          <Metric label="Professores" value={counts.teachers} detail="Contas de professor" />
          <Metric
            label="Palavra-passe padrão"
            value={counts.pendingPassword}
            detail={counts.pendingPassword ? 'Ainda por trocar' : 'Todas trocadas'}
            tone={counts.pendingPassword > 0 ? 'warning' : 'default'}
          />
        </div>
      </section>

      {activityStatus === 'error' && (
        <p
          role="status"
          className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200"
        >
          <strong className="font-semibold">A coluna de actividade não está disponível.</strong>{' '}
          {activityError} O diretório continua a funcionar.
        </p>
      )}

      <DashboardTable<AdminUser>
        label="Utilizadores da academia"
        minWidth="1050px"
        stackBelow="xl"
        data={rows}
        emptyMessage={
          users.length ? 'Nenhum utilizador corresponde a estes filtros.' : 'Ainda não há contas na academia.'
        }
        emptyHint={
          users.length
            ? 'Mude o papel ou o estado, ou limpe os filtros para voltar à lista inteira.'
            : 'A primeira conta abre a academia. Crie-a com «Criar utilizador», no canto superior direito.'
        }
        emptyAction={
          users.length > 0 ? (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setRole('ALL');
                setStatus('ALL');
              }}
              className="text-sm font-semibold text-accent underline underline-offset-4 dark:text-gold-400"
            >
              Limpar filtros
            </button>
          ) : undefined
        }
        toolbar={
          <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_170px_170px_150px]">
            <label className="relative block">
              <span className="sr-only">Pesquisar utilizadores</span>
              <Search
                size={16}
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-strong"
              />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="ledger-input pl-10"
                placeholder="Pesquisar nome, e-mail, telefone ou biografia"
              />
            </label>
            <select
              value={role}
              onChange={(event) => setRole(event.target.value as 'ALL' | UserRole)}
              className="ledger-input"
              aria-label="Filtrar por papel"
            >
              <option value="ALL">Todos os papéis</option>
              <option value="ALUNO">Alunos</option>
              <option value="PROFESSOR">Professores</option>
              <option value="ADMIN">Administradores</option>
            </select>
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value as StatusFilter)}
              className="ledger-input"
              aria-label="Filtrar por estado da conta"
            >
              <option value="ALL">Todos os estados</option>
              <option value="ACTIVE">Com acesso</option>
              <option value="SUSPENDED">Suspensos</option>
              <option value="INACTIVE">Inactivos</option>
            </select>
            <select
              value={period}
              onChange={(event) => setPeriod(Number(event.target.value) as 7 | 30 | 90)}
              className="ledger-input"
              aria-label="Período da coluna de actividade"
            >
              <option value={7}>Actividade: 7 dias</option>
              <option value={30}>Actividade: 30 dias</option>
              <option value={90}>Actividade: 90 dias</option>
            </select>
          </div>
        }
        columns={[
          {
            key: 'firstName',
            label: 'Utilizador',
            render: (user) => (
              <div className="flex min-w-[210px] items-center gap-3">
                <Avatar user={user} size={40} />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink-900 dark:text-cream-100">
                    {user.firstName} {user.lastName}
                  </p>
                  <p className="mt-0.5 truncate font-mono text-2xs text-muted-strong">ID {user.id.slice(0, 8)}</p>
                </div>
              </div>
            ),
          },
          {
            key: 'email',
            label: 'Contacto',
            render: (user) => (
              <div className="min-w-[180px]">
                <p className="max-w-[210px] truncate text-xs text-ink-900 dark:text-cream-100">{user.email}</p>
                <p className="mt-1 text-sm text-muted-strong">{user.phone || 'Sem telefone'}</p>
              </div>
            ),
          },
          {
            key: 'bio',
            label: 'Biografia',
            render: (user) => (
              <p className="line-clamp-2 max-w-[230px] text-xs leading-relaxed text-muted-strong">
                {user.bio || 'Sem biografia'}
              </p>
            ),
          },
          { key: 'role', label: 'Papel', render: (user) => <RoleBadge role={user.role} /> },
          {
            key: 'status',
            label: 'Estado',
            render: (user) => (
              <div className="flex flex-col gap-1.5">
                <StatusBadge status={user.status} />
                {user.mustChangePassword && <PasswordBadge />}
              </div>
            ),
          },
          {
            key: 'activity',
            label: `Sessões · ${period} d`,
            render: (user) => {
              const row = activity.get(user.id);
              if (activityStatus === 'error') {
                return <span className="text-2xs text-muted-strong">Indisponível</span>;
              }
              if (activityStatus === 'loading') {
                return <span className="text-2xs text-muted-strong">A carregar…</span>;
              }
              if (!row) return <span className="text-2xs text-muted-strong">—</span>;
              return (
                <div className="min-w-[124px]">
                  <p className="font-mono text-sm font-bold text-ink-900 dark:text-cream-100">
                    {row.sessions}
                    <span className="ml-1 font-sans text-2xs font-normal text-muted-strong">
                      {row.sessions === 1 ? 'entrada' : 'entradas'}
                    </span>
                  </p>
                  <p className="mt-0.5 text-2xs text-muted-strong">
                    {row.pageViews} páginas · {row.activeDays} dias
                  </p>
                </div>
              );
            },
          },
          {
            key: 'lastSeen',
            label: 'Último acesso',
            render: (user) => {
              const row = activity.get(user.id);
              return (
                <div className="min-w-[130px]">
                  <p className="text-xs text-ink-900 dark:text-cream-100">
                    {row ? formatRelative(row.lastSeen) : '—'}
                  </p>
                  <p className="mt-0.5 max-w-[160px] truncate text-2xs text-muted-strong">
                    {row?.lastPath ? row.lastPath : 'Sem registo'}
                  </p>
                </div>
              );
            },
          },
          {
            key: 'learning',
            label: 'Aulas e vídeo',
            render: (user) => {
              const row = activity.get(user.id);
              if (!row) return <span className="text-2xs text-muted-strong">—</span>;
              return (
                <div className="min-w-[110px]">
                  <p className="text-xs text-ink-900 dark:text-cream-100">
                    {row.lessonsOpened} aberta(s)
                  </p>
                  <p className="mt-0.5 text-2xs text-muted-strong">
                    {row.lessonsCompleted} concluída(s) · {formatDuration(row.videoSeconds)}
                  </p>
                </div>
              );
            },
          },
          {
            key: 'actions',
            label: 'Acções',
            align: 'right',
            render: (user) => (
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelected(user)}
                  className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-cream-250 px-2.5 text-xs font-bold text-ink-900 hover:border-accent dark:border-ink-750 dark:text-cream-100"
                >
                  <Eye size={13} aria-hidden="true" />
                  Detalhes
                </button>
                <button
                  type="button"
                  onClick={() => setPending(user)}
                  className="inline-flex min-h-9 items-center rounded-lg px-2.5 text-xs font-bold text-accent hover:bg-cream-150 dark:text-gold-400 dark:hover:bg-ink-800"
                >
                  {user.status === 'ACTIVE' ? 'Suspender' : 'Reactivar'}
                </button>
              </div>
            ),
          },
        ]}
        renderCard={(user) => (
          <div className="flex items-center gap-3 rounded-xl border border-cream-250 p-3 dark:border-ink-750">
            <Avatar user={user} size={40} />
            <div className="min-w-0 flex-1">
              <b className="block truncate text-sm text-ink-900 dark:text-cream-100">
                {user.firstName} {user.lastName}
              </b>
              <span className="mt-1 block truncate text-sm text-muted-strong">{user.email}</span>
              <span className="mt-1.5 flex flex-wrap gap-1.5">
                <StatusBadge status={user.status} />
                {user.mustChangePassword && <PasswordBadge />}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSelected(user)}
              className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-lg border border-cream-250 px-2.5 text-xs font-bold text-ink-900 dark:border-ink-750 dark:text-cream-100"
            >
              Detalhes
              <ChevronRight size={14} aria-hidden="true" />
            </button>
          </div>
        )}
      />

      {selected && (
        <Suspense fallback={null}>
          <UserRecordDialog
            userId={selected.id}
            fallbackName={`${selected.firstName} ${selected.lastName}`.trim()}
            onClose={() => setSelected(null)}
            onChanged={() => void onRefresh()}
          />
        </Suspense>
      )}

      {showCreate && (
        <CreateUserDialog
          form={form}
          setForm={setForm}
          busy={busy}
          onClose={() => setShowCreate(false)}
          onSubmit={prepareCreate}
        />
      )}

      <ConfirmDialog
        open={Boolean(pending)}
        title={pending?.status === 'ACTIVE' ? 'Suspender esta conta?' : 'Reactivar esta conta?'}
        description={
          pending
            ? `O acesso de ${pending.firstName} ${pending.lastName} muda imediatamente. Notas e mensagens ficam guardadas.`
            : ''
        }
        confirmLabel={pending?.status === 'ACTIVE' ? 'Suspender conta' : 'Reactivar conta'}
        danger={pending?.status === 'ACTIVE'}
        busy={busy}
        onCancel={() => setPending(null)}
        onConfirm={toggle}
      />

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Apagar a conta em definitivo?"
        description={
          toDelete
            ? `A conta de ${toDelete.firstName} ${toDelete.lastName} (${toDelete.email}) é removida e a pessoa perde o acesso. Não se desfaz.`
            : ''
        }
        confirmLabel="Apagar conta"
        danger
        busy={busy}
        requireText={toDelete?.email}
        onCancel={() => setToDelete(null)}
        onConfirm={remove}
      />

      <ConfirmDialog
        open={confirmAdmin}
        title="Criar uma conta de administração?"
        description="Um administrador vê todos os dados da academia, cria e apaga contas e publica cursos. Confirme que é mesmo esta pessoa."
        confirmLabel="Criar administrador"
        danger
        busy={busy}
        onCancel={() => setConfirmAdmin(false)}
        onConfirm={() => void create()}
      />
    </div>
  );
}

function Metric({
  label,
  value,
  detail,
  tone = 'default',
}: {
  label: string;
  value: number;
  detail: string;
  tone?: 'default' | 'warning';
}) {
  return (
    <div
      className={`rounded-xl border p-3 ${
        tone === 'warning'
          ? 'border-amber-300 bg-amber-50 dark:border-amber-900/60 dark:bg-amber-950/30'
          : 'border-cream-250 bg-cream-200 dark:border-ink-750 dark:bg-ink-950'
      }`}
    >
      <p className="text-2xs font-semibold text-muted-strong">{label}</p>
      <p
        className={`mt-1 font-serif text-xl font-semibold ${tone === 'warning' ? 'text-amber-800 dark:text-amber-300' : 'text-ink-900 dark:text-white'}`}
      >
        {value}
      </p>
      <p className="mt-0.5 text-xs text-muted-strong">{detail}</p>
    </div>
  );
}

function Avatar({ user, size }: { user: AdminUser; size: number }) {
  if (user.avatarUrl) {
    return (
      <img
        width={size}
        height={size}
        src={user.avatarUrl}
        alt=""
        className="shrink-0 rounded-full object-cover"
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-full bg-cream-150 text-xs font-bold text-accent dark:bg-ink-800 dark:text-gold-400"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {initials(user)}
    </span>
  );
}

function RoleBadge({ role }: { role: UserRole }) {
  return (
    <span className="inline-flex rounded-lg bg-cream-150 px-2 py-1 font-mono text-2xs font-bold text-accent dark:bg-ink-800 dark:text-gold-400">
      {roleLabel[role]}
    </span>
  );
}

/** Três estados, três nomes. Antes tudo o que não era `ACTIVE` dizia «Suspenso». */
function StatusBadge({ status }: { status: AdminUser['status'] }) {
  const when = {
    ACTIVE: {
      label: 'Com acesso',
      icon: <UserCheck size={11} aria-hidden="true" />,
      className: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300',
    },
    SUSPENDED: {
      label: 'Suspenso',
      icon: <ShieldAlert size={11} aria-hidden="true" />,
      className: 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300',
    },
    INACTIVE: {
      label: 'Inactivo',
      icon: <UserX size={11} aria-hidden="true" />,
      className: 'bg-cream-150 text-muted-strong dark:bg-ink-800 dark:text-cream-100/70',
    },
  }[status] ?? {
    label: status,
    icon: null,
    className: 'bg-cream-150 text-muted-strong dark:bg-ink-800',
  };

  return (
    <span
      className={`inline-flex w-fit items-center gap-1 rounded-lg px-2 py-1 font-mono text-2xs font-bold ${when.className}`}
    >
      {when.icon}
      {when.label}
    </span>
  );
}

function PasswordBadge() {
  return (
    <span className="inline-flex w-fit items-center gap-1 rounded-lg bg-amber-50 px-2 py-1 font-mono text-2xs font-bold text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
      <ShieldCheck size={11} aria-hidden="true" />
      Padrão por trocar
    </span>
  );
}

function CreateUserDialog({
  form,
  setForm,
  busy,
  onClose,
  onSubmit,
}: {
  form: CreateForm;
  setForm: Dispatch<SetStateAction<CreateForm>>;
  busy: boolean;
  onClose: () => void;
  onSubmit: (event: FormEvent) => void;
}) {
  const [showPassword, setShowPassword] = useState(false);
  const panelRef = useRef<HTMLFormElement>(null);
  useDialog(true, onClose, panelRef);

  // Palavra-passe temporária legível: 12 caracteres, sem letras ambíguas
  // (0/O, 1/l/I) — vai ser lida em voz alta ao balcão ou copiada à mão.
  const generatePassword = () => {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
    const bytes = new Uint32Array(12);
    crypto.getRandomValues(bytes);
    const generated = Array.from(bytes, (n) => alphabet[n % alphabet.length]).join('');
    setForm((current) => ({ ...current, password: generated }));
    setShowPassword(true);
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
      <button
        onClick={onClose}
        aria-label="Fechar criação de utilizador"
        className="absolute inset-0 cursor-default bg-ink-900/50 backdrop-blur-sm"
      />
      <form
        ref={panelRef}
        onSubmit={onSubmit}
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-user-title"
        tabIndex={-1}
        className="relative z-10 max-h-[90dvh] w-full max-w-2xl overflow-y-auto overscroll-contain rounded-2xl bg-white p-5 shadow-2xl dark:bg-ink-900 sm:p-6"
      >
        <p className="ledger-eyebrow">Nova conta</p>
        <div className="mt-2 flex items-start justify-between gap-4">
          <div>
            <h2
              id="create-user-title"
              className="font-serif text-xl font-semibold text-ink-900 dark:text-white"
            >
              Criar utilizador
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-muted-strong">
              A palavra-passe é entregue agora ao utilizador. Ele troca-a no primeiro acesso e a
              administração não volta a vê-la.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-muted-strong hover:bg-cream-150 dark:hover:bg-ink-800"
            aria-label="Fechar"
          >
            <X size={17} aria-hidden="true" />
          </button>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <Field label="Nome completo">
            <input
              required
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              className="ledger-input mt-1.5"
              placeholder="Nome e apelido"
            />
          </Field>
          <Field label="Papel">
            <select
              value={form.role}
              onChange={(event) => setForm({ ...form, role: event.target.value as UserRole })}
              className="ledger-input mt-1.5"
            >
              <option value="ALUNO">Aluno</option>
              <option value="PROFESSOR">Professor</option>
              <option value="ADMIN">Administrador</option>
            </select>
          </Field>
          <Field label="E-mail">
            <input
              required
              type="email"
              value={form.email}
              onChange={(event) => setForm({ ...form, email: event.target.value })}
              className="ledger-input mt-1.5"
              placeholder="nome@instituicao.ao"
            />
          </Field>
          <Field label="Telefone">
            <input
              value={form.phone}
              onChange={(event) => setForm({ ...form, phone: event.target.value })}
              className="ledger-input mt-1.5"
              placeholder="+244 9xx xxx xxx"
            />
          </Field>

          <div className="sm:col-span-2">
            <Field label="Palavra-passe de acesso">
              <div className="mt-1.5 flex gap-2">
                <div className="relative flex-1">
                  <input
                    required
                    minLength={8}
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={form.password}
                    onChange={(event) => setForm({ ...form, password: event.target.value })}
                    className="ledger-input pr-10"
                    placeholder="Mínimo de 8 caracteres"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={showPassword ? 'Esconder palavra-passe' : 'Mostrar palavra-passe'}
                    aria-pressed={showPassword}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-muted-strong hover:bg-cream-150 hover:text-ink-900 dark:hover:bg-ink-800"
                  >
                    <Eye size={16} aria-hidden="true" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={generatePassword}
                  className="ledger-secondary inline-flex shrink-0 items-center gap-1.5 px-3 text-sm"
                >
                  <KeyRound size={15} aria-hidden="true" />
                  Gerar
                </button>
              </div>
            </Field>
            <p className="mt-1.5 text-2xs leading-relaxed text-muted-strong">
              {DEFAULT_PASSWORD_HINT}
            </p>
          </div>

          <div className="sm:col-span-2">
            <Field label="Biografia">
              <textarea
                value={form.bio}
                onChange={(event) => setForm({ ...form, bio: event.target.value })}
                className="ledger-input mt-1.5 min-h-20 resize-y"
                placeholder="Função, área ou breve apresentação"
              />
            </Field>
          </div>
        </div>

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className="ledger-secondary">
            Cancelar
          </button>
          <button
            disabled={busy}
            className="ledger-primary inline-flex items-center justify-center gap-2"
          >
            {busy ? (
              'A criar…'
            ) : (
              <>
                <Plus size={15} aria-hidden="true" />
                Criar utilizador
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block text-xs font-semibold text-ink-900 dark:text-white">
      {label}
      {children}
    </label>
  );
}
