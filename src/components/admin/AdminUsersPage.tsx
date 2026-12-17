import { Dispatch, FormEvent, ReactNode, SetStateAction, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronRight, Eye, KeyRound, Mail, Phone, Plus, Search, ShieldAlert, UserCheck, Users, X } from 'lucide-react';
import { User, UserRole } from '../../types';
import { supabase } from '../../lib/supabase/client';
import { useToast } from '../ui/Toast';
import ConfirmDialog from './ConfirmDialog';
import { useDialog } from '../../hooks/useDialog';
import { SYSTEM_DEFAULT_PASSWORD, DEFAULT_PASSWORD_HINT } from '../../config/account';

type AdminUser = User & { bio?: string; createdAt?: string };
interface Props {
  users: AdminUser[];
  /** Termo da pesquisa da topbar; entra na mesma pesquisa local. */
  search?: string;
  onRefresh: () => Promise<void> | void;
  /** Dados de uma candidatura usados para pré-preencher a criação de utilizador. */
  prefill?: { name: string; email: string; phone: string } | null;
  onPrefillConsumed?: () => void;
}
const roleLabel: Record<UserRole, string> = { ALUNO: 'Aluno', PROFESSOR: 'Professor', ADMIN: 'Administrador' };
const initials = (user: AdminUser) => `${user.firstName?.[0] || ''}${user.lastName?.[0] || ''}`.toUpperCase() || 'U';

export default function AdminUsersPage({ users, search = '', onRefresh, prefill = null, onPrefillConsumed }: Props) {
  const toast = useToast();
  const [query, setQuery] = useState(''); const [role, setRole] = useState<'ALL' | UserRole>('ALL'); const [status, setStatus] = useState<'ALL' | 'ACTIVE' | 'SUSPENDED'>('ALL');
  const [showCreate, setShowCreate] = useState(false); const [selected, setSelected] = useState<AdminUser | null>(null); const [pending, setPending] = useState<AdminUser | null>(null); const [busy, setBusy] = useState(false);
  const [toDelete, setToDelete] = useState<AdminUser | null>(null);
  const [form, setForm] = useState({ name: '', email: '', phone: '', bio: '', password: SYSTEM_DEFAULT_PASSWORD, role: 'ALUNO' as UserRole });

  // Abre automaticamente o formulário de criação quando uma candidatura envia dados pré-preenchidos.
  useEffect(() => {
    if (!prefill) return;
    setForm((current) => ({ ...current, name: prefill.name, email: prefill.email, phone: prefill.phone, role: 'ALUNO' }));
    setShowCreate(true);
    onPrefillConsumed?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefill]);
  // A pesquisa efetiva combina a caixa da página com a pesquisa da topbar.
  const effectiveQuery = (query || search).trim().toLowerCase();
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
  const counts = useMemo(() => ({ active: users.filter((u) => u.status === 'ACTIVE').length, students: users.filter((u) => u.role === 'ALUNO').length, teachers: users.filter((u) => u.role === 'PROFESSOR').length }), [users]);

  const create = async (event: FormEvent) => { event.preventDefault(); setBusy(true); try { const { data, error } = await supabase.functions.invoke('admin-users', { body: { action: 'create', email: form.email.trim(), password: form.password, nome_completo: form.name.trim(), telefone: form.phone.trim() || null, biografia: form.bio.trim() || null, role: form.role } }); if (error || data?.error) throw new Error(error?.message || data?.error || 'Não foi possível criar a conta.'); toast.success('Conta criada com sucesso. Entregue a palavra-passe temporária ao utilizador por canal seguro.'); setShowCreate(false); setForm({ name: '', email: '', phone: '', bio: '', password: SYSTEM_DEFAULT_PASSWORD, role: 'ALUNO' }); await onRefresh(); } catch (error: any) { toast.error(error?.message || 'Erro ao criar conta.'); } finally { setBusy(false); } };
  const toggle = async () => { if (!pending) return; setBusy(true); try { const next = pending.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE'; const { data, error } = await supabase.functions.invoke('admin-users', { body: { action: 'update-status', id: pending.id, status: next } }); if (error || data?.error) throw new Error(error?.message || data?.error || 'Falha ao atualizar conta.'); toast.success(next === 'ACTIVE' ? 'Conta reativada.' : 'Conta suspensa.'); setPending(null); setSelected(null); await onRefresh(); } catch (error: any) { toast.error(error?.message || 'Erro ao atualizar conta.'); } finally { setBusy(false); } };
  const remove = async () => {
    if (!toDelete) return;
    setBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke('admin-users', { body: { action: 'delete', id: toDelete.id } });
      if (error || data?.error) throw new Error(error?.message || data?.error || 'Não foi possível apagar a conta.');
      toast.success('Conta apagada.');
      setToDelete(null);
      setSelected(null);
      await onRefresh();
    } catch (error: any) {
      toast.error(error?.message || 'Erro ao apagar conta.');
    } finally {
      setBusy(false);
    }
  };

  return <div className="mx-auto max-w-[1440px] space-y-5 text-left">
    <section className="ledger-panel overflow-hidden p-5 sm:p-6"><div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between"><div><p className="ledger-eyebrow">Diretório da academia</p><h1 className="mt-2 font-serif text-2xl font-semibold text-ink-900 dark:text-white">Utilizadores</h1><p className="mt-2 max-w-2xl text-sm text-muted-strong">Consulte e atualize identidades, perfis e estados de acesso.</p></div><button onClick={() => setShowCreate(true)} className="ledger-primary inline-flex items-center justify-center gap-2"><Plus size={16}/>Criar utilizador</button></div><div className="mt-6 grid gap-3 sm:grid-cols-3"><Metric label="Ativos" value={counts.active} detail="Acesso liberado"/><Metric label="Alunos" value={counts.students} detail="Matrículas ativas"/><Metric label="Professores" value={counts.teachers} detail="Contas de professor"/></div></section>
    <section className="ledger-panel overflow-hidden"><div className="border-b border-cream-250 p-4 dark:border-ink-750"><div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_170px_170px]"><label className="relative"><span className="sr-only">Pesquisar utilizadores</span><Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-strong"/><input value={query} onChange={event => setQuery(event.target.value)} className="ledger-input pl-10" placeholder="Pesquisar nome, e-mail, telefone ou biografia"/></label><select value={role} onChange={event => setRole(event.target.value as 'ALL' | UserRole)} className="ledger-input"><option value="ALL">Todos os papéis</option><option value="ALUNO">Alunos</option><option value="PROFESSOR">Professores</option><option value="ADMIN">Administradores</option></select><select value={status} onChange={event => setStatus(event.target.value as 'ALL' | 'ACTIVE' | 'SUSPENDED')} className="ledger-input"><option value="ALL">Todos os estados</option><option value="ACTIVE">Ativos</option><option value="SUSPENDED">Suspensos</option></select></div></div>
      <div className="hidden overflow-x-auto xl:block"><table className="w-full min-w-[1050px]"><thead className="bg-cream-200 dark:bg-ink-950"><tr className="text-left ledger-eyebrow text-muted-strong"><th className="px-5 py-3.5">Utilizador</th><th className="px-5 py-3.5">Contacto</th><th className="px-5 py-3.5">Biografia</th><th className="px-5 py-3.5">Papel</th><th className="px-5 py-3.5">Estado</th><th className="px-5 py-3.5 text-right">Ações</th></tr></thead><tbody className="divide-y divide-cream-250 dark:divide-ink-750">{rows.map(user => <tr key={user.id} className="group cursor-pointer transition-colors hover:bg-cream-200 dark:hover:bg-ink-950" onClick={() => setSelected(user)}><td className="px-5 py-4"><div className="flex min-w-[220px] items-center gap-3">{user.avatarUrl ? <img width={40} height={40} src={user.avatarUrl} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover"/> : <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-cream-150 text-xs font-bold text-accent">{initials(user)}</span>}<div className="min-w-0"><p className="truncate text-sm font-semibold text-ink-900 dark:text-white">{user.firstName} {user.lastName}</p><p className="mt-0.5 truncate font-mono text-xs text-muted-strong">ID · {user.id.slice(0, 8)}</p></div></div></td><td className="px-5 py-4"><p className="max-w-[210px] truncate text-xs text-ink-900 dark:text-white">{user.email}</p><p className="mt-1 text-sm text-muted-strong">{user.phone || 'Telefone não indicado'}</p></td><td className="px-5 py-4"><p className="max-w-[230px] line-clamp-2 text-xs leading-relaxed text-muted-strong">{user.bio || 'Sem biografia registada.'}</p></td><td className="px-5 py-4"><RoleBadge role={user.role}/></td><td className="px-5 py-4"><StatusBadge status={user.status}/></td><td className="px-5 py-4"><div className="flex justify-end gap-2"><button onClick={event => { event.stopPropagation(); setSelected(user); }} className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-cream-250 px-2.5 text-xs font-bold text-ink-900 hover:border-accent dark:border-ink-750 dark:text-white"><Eye size={13}/>Detalhes</button><button onClick={event => { event.stopPropagation(); setPending(user); }} className="inline-flex min-h-9 items-center rounded-lg px-2.5 text-xs font-bold text-accent hover:bg-cream-150">{user.status === 'ACTIVE' ? 'Suspender' : 'Reativar'}</button></div></td></tr>)}</tbody></table></div>
      <div className="space-y-2 p-3 xl:hidden">{rows.map(user => <button key={user.id} onClick={() => setSelected(user)} className="flex w-full items-center gap-3 rounded-xl border border-cream-250 p-3 text-left hover:bg-cream-200 dark:border-ink-750 dark:hover:bg-ink-950">{user.avatarUrl ? <img width={40} height={40} src={user.avatarUrl} alt="" className="h-10 w-10 rounded-full object-cover"/> : <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-cream-150 text-xs font-bold text-accent">{initials(user)}</span>}<span className="min-w-0 flex-1"><b className="block truncate text-sm text-ink-900 dark:text-white">{user.firstName} {user.lastName}</b><span className="mt-1 block truncate text-sm text-muted-strong">{user.email}</span></span><ChevronRight size={16} className="text-[#A8A29E]"/></button>)}</div>
      {!rows.length && <div className="flex min-h-56 flex-col items-center justify-center p-8 text-center"><Users className="text-accent" size={24}/><p className="mt-3 text-sm text-muted-strong">Nenhum utilizador corresponde aos filtros atuais.</p><button type="button" onClick={() => { setQuery(''); setRole('ALL'); setStatus('ALL'); }} className="mt-3 text-sm font-semibold text-accent underline underline-offset-4">Limpar filtros da página</button></div>}</section>
    {selected && <UserDetails user={selected} onClose={() => setSelected(null)} onToggle={() => setPending(selected)} onDelete={() => setToDelete(selected)}/>} {showCreate && <CreateUserDialog form={form} setForm={setForm} busy={busy} onClose={() => setShowCreate(false)} onSubmit={create}/>}<ConfirmDialog open={Boolean(pending)} title={pending?.status === 'ACTIVE' ? 'Suspender acesso?' : 'Reativar acesso?'} description={pending ? `Esta ação altera o acesso de ${pending.firstName} ${pending.lastName}.` : ''} confirmLabel={pending?.status === 'ACTIVE' ? 'Suspender conta' : 'Reativar conta'} danger={pending?.status === 'ACTIVE'} busy={busy} onCancel={() => setPending(null)} onConfirm={toggle}/><ConfirmDialog open={Boolean(toDelete)} title="Apagar conta em definitivo?" description={toDelete ? `A conta de ${toDelete.firstName} ${toDelete.lastName} (${toDelete.email}) é removida e a pessoa perde o acesso. Esta acção não se desfaz.` : ''} confirmLabel="Apagar conta" danger busy={busy} requireText={toDelete?.email} onCancel={() => setToDelete(null)} onConfirm={remove}/>
  </div>;
}
function Metric({ label, value, detail }: { label: string; value: number; detail: string }) { return <div className="rounded-xl border border-cream-250 bg-cream-200 p-3 dark:border-ink-750 dark:bg-ink-950"><p className="text-2xs font-semibold text-muted-strong">{label}</p><p className="mt-1 font-serif text-xl font-semibold text-ink-900 dark:text-white">{value}</p><p className="mt-0.5 text-xs text-muted-strong">{detail}</p></div>; }
function RoleBadge({ role }: { role: UserRole }) { return <span className="inline-flex rounded-lg bg-cream-150 px-2 py-1 font-mono text-2xs font-bold text-accent">{roleLabel[role]}</span>; }
function StatusBadge({ status }: { status: User['status'] }) { const active=status==='ACTIVE'; return <span className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 font-mono text-2xs font-bold ${active?'bg-emerald-50 text-emerald-700':'bg-rose-50 text-rose-700'}`}>{active?<UserCheck size={11}/>:<ShieldAlert size={11}/>}{active?'Ativo':'Suspenso'}</span>; }
function UserDetails({ user, onClose, onToggle, onDelete }: { user: AdminUser; onClose: () => void; onToggle: () => void; onDelete: () => void }) {
  const panelRef = useRef<HTMLElement>(null);
  useDialog(true, onClose, panelRef);
  return <div className="fixed inset-0 z-[90] flex justify-end"><button onClick={onClose} aria-label="Fechar detalhes do utilizador" className="absolute inset-0 cursor-default bg-ink-900/50 backdrop-blur-sm"/><aside ref={panelRef} role="dialog" aria-modal="true" aria-label="Detalhes do utilizador" tabIndex={-1} className="relative h-full w-full max-w-md overflow-y-auto bg-white p-5 shadow-2xl dark:bg-ink-900 sm:p-6"><div className="flex items-start justify-between"><p className="ledger-eyebrow">Perfil institucional</p><button onClick={onClose} className="rounded-lg p-2 text-muted-strong hover:bg-cream-150" aria-label="Fechar"><X size={17}/></button></div><div className="mt-5 flex items-center gap-4">{user.avatarUrl?<img width={56} height={56} src={user.avatarUrl} alt="" className="h-14 w-14 rounded-full object-cover"/>:<span className="flex h-14 w-14 items-center justify-center rounded-full bg-cream-150 text-lg font-black text-accent">{initials(user)}</span>}<div><h2 className="font-serif text-xl font-semibold text-ink-900 dark:text-white">{user.firstName} {user.lastName}</h2><div className="mt-2 flex gap-2"><RoleBadge role={user.role}/><StatusBadge status={user.status}/></div></div></div><dl className="mt-7 space-y-4"><Detail icon={<Mail size={15}/>} label="E-mail" value={user.email}/><Detail icon={<Phone size={15}/>} label="Telefone" value={user.phone || 'Não indicado'}/><Detail icon={<Users size={15}/>} label="Biografia" value={user.bio || 'Nenhuma biografia registada.'}/><Detail icon={<KeyRound size={15}/>} label="Palavra-passe" value={user.status === 'ACTIVE' ? "Só o próprio a pode mudar, em «A minha conta». A administração não redefine nem vê palavras-passe." : "Conta suspensa: sem acesso até ser reactivada."}/></dl><button onClick={onToggle} className="mt-8 ledger-secondary w-full">{user.status === 'ACTIVE' ? 'Suspender acesso' : 'Reativar acesso'}</button><div className="mt-8 rounded-xl border border-rose-200 p-4 dark:border-rose-900/60"><p className="text-xs font-semibold text-rose-700 dark:text-rose-300">Apagar conta</p><p className="mt-1 text-2xs leading-relaxed text-muted-strong">Remove a conta e o acesso em definitivo. O histórico académico associado fica sem titular.</p><button onClick={onDelete} className="mt-3 min-h-10 w-full rounded-lg border border-rose-300 px-3 text-xs font-mono font-bold uppercase text-rose-700 hover:bg-rose-50 dark:border-rose-900/60 dark:text-rose-300 dark:hover:bg-rose-950/40">Apagar conta…</button></div></aside></div>; }
function Detail({ icon, label, value }: { icon: ReactNode; label: string; value: string }) { return <div className="flex gap-3"><span className="mt-0.5 text-accent">{icon}</span><div><dt className="text-2xs font-semibold text-muted-strong">{label}</dt><dd className="mt-1 text-sm leading-relaxed text-ink-900 dark:text-white">{value}</dd></div></div>; }
function CreateUserDialog({ form, setForm, busy, onClose, onSubmit }: { form: { name:string; email:string; phone:string; bio:string; password:string; role:UserRole }; setForm: Dispatch<SetStateAction<{ name:string; email:string; phone:string; bio:string; password:string; role:UserRole }>>; busy:boolean; onClose:()=>void; onSubmit:(event:FormEvent)=>void }) {
  const [showPassword, setShowPassword] = useState(false);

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

  const panelRef = useRef<HTMLFormElement>(null);
  useDialog(true, onClose, panelRef);
  return <div className="fixed inset-0 z-[90] flex items-center justify-center p-4"><button onClick={onClose} aria-label="Fechar criação de utilizador" className="absolute inset-0 cursor-default bg-ink-900/50 backdrop-blur-sm"/><form ref={panelRef} onSubmit={onSubmit} role="dialog" aria-modal="true" aria-labelledby="create-user-title" tabIndex={-1} className="relative z-10 max-h-[90dvh] w-full max-w-2xl overflow-y-auto overscroll-contain rounded-2xl bg-white p-5 shadow-2xl dark:bg-ink-900 sm:p-6"><p className="ledger-eyebrow">Nova identidade</p><div className="mt-2 flex items-start justify-between gap-4"><div><h2 id="create-user-title" className="font-serif text-xl font-semibold text-ink-900 dark:text-white">Criar utilizador</h2><p className="mt-1 text-xs leading-relaxed text-muted-strong">A palavra-passe temporária só é definida agora e não será armazenada ou exibida novamente na área administrativa.</p></div><button type="button" onClick={onClose} className="rounded-lg p-2 text-muted-strong hover:bg-cream-150" aria-label="Fechar"><X size={17}/></button></div><div className="mt-6 grid gap-4 sm:grid-cols-2"><Field label="Nome completo"><input required value={form.name} onChange={event=>setForm({...form,name:event.target.value})} className="ledger-input mt-1.5" placeholder="Nome e apelido"/></Field><Field label="Papel"><select value={form.role} onChange={event=>setForm({...form,role:event.target.value as UserRole})} className="ledger-input mt-1.5"><option value="ALUNO">Aluno</option><option value="PROFESSOR">Professor</option><option value="ADMIN">Administrador</option></select></Field><Field label="E-mail"><input required type="email" value={form.email} onChange={event=>setForm({...form,email:event.target.value})} className="ledger-input mt-1.5" placeholder="nome@instituicao.ao"/></Field><Field label="Telefone"><input value={form.phone} onChange={event=>setForm({...form,phone:event.target.value})} className="ledger-input mt-1.5" placeholder="+244 9xx xxx xxx"/></Field><Field label="Palavra-passe temporária"><div className="mt-1.5 flex gap-2"><div className="relative flex-1"><input required minLength={8} type={showPassword ? "text" : "password"} autoComplete="new-password" value={form.password} onChange={event=>setForm({...form,password:event.target.value})} className="ledger-input pr-10" placeholder="Mínimo de 8 caracteres"/><button type="button" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? "Esconder palavra-passe" : "Mostrar palavra-passe"} aria-pressed={showPassword} className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-muted-strong hover:bg-cream-150 hover:text-ink-900 dark:hover:bg-ink-800"><Eye size={16} aria-hidden="true"/></button></div><button type="button" onClick={generatePassword} className="ledger-secondary inline-flex shrink-0 items-center gap-1.5 px-3 text-sm"><KeyRound size={15} aria-hidden="true"/>Gerar</button></div><p className="mt-1.5 text-2xs leading-relaxed text-muted-strong">{DEFAULT_PASSWORD_HINT}</p></Field><Field label="Biografia"><textarea value={form.bio} onChange={event=>setForm({...form,bio:event.target.value})} className="ledger-input mt-1.5 min-h-20 resize-y" placeholder="Função, área ou breve apresentação"/></Field></div><div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><button type="button" onClick={onClose} className="ledger-secondary">Cancelar</button><button disabled={busy} className="ledger-primary inline-flex items-center justify-center gap-2">{busy?'A criar…':<><Plus size={15}/>Criar utilizador</>}</button></div></form></div>; }
function Field({ label, children }: { label: string; children: ReactNode }) { return <label className="text-xs font-semibold text-ink-900 dark:text-white">{label}{children}</label>; }
