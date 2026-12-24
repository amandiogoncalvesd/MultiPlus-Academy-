import React, { useMemo, useRef, useState } from 'react';
import { X, Search, Check, Send } from 'lucide-react';
import { motion } from 'motion/react';
import { useDialog } from '../../hooks/useDialog';
import { toast } from '../ui/Toast';
import { roleLabel } from '../../lib/messaging/permissions';
import type { UserRole } from '../../types';

interface Contact {
  id: string;
  email: string;
  nome_completo: string;
  role: string;
  foto_perfil?: string | null;
  turmas?: string[];
}

interface BulkSendModalProps {
  contacts: Contact[];
  onClose: () => void;
  onSendBulk: (targetIds: string[], text: string) => Promise<void>;
}

const PAPEIS: UserRole[] = ['ALUNO', 'PROFESSOR', 'ADMIN'];

/**
 * Envio em massa (administração).
 *
 * O botão existia, mas obrigava a marcar pessoa a pessoa. Com 200 alunos, «todos
 * os alunos» tem de ser um clique — e é isso que este ecrã passa a oferecer,
 * além da selecção individual e da pesquisa por nome, e-mail ou turma.
 */
export default function BulkSendModal({ contacts, onClose, onSendBulk }: BulkSendModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  useDialog(true, onClose, panelRef);
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const filtrados = useMemo(() => {
    const termo = search.trim().toLowerCase();
    if (!termo) return contacts;
    return contacts.filter(
      (c) =>
        c.nome_completo.toLowerCase().includes(termo) ||
        c.email.toLowerCase().includes(termo) ||
        (c.turmas ?? []).some((t) => t.toLowerCase().includes(termo)),
    );
  }, [contacts, search]);

  const toggle = (id: string) =>
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));

  const todosFiltradosMarcados = filtrados.length > 0 && filtrados.every((c) => selectedIds.includes(c.id));

  const marcarTodosFiltrados = () => {
    if (todosFiltradosMarcados) {
      const ids = new Set(filtrados.map((c) => c.id));
      setSelectedIds((prev) => prev.filter((id) => !ids.has(id)));
    } else {
      setSelectedIds((prev) => [...new Set([...prev, ...filtrados.map((c) => c.id)])]);
    }
  };

  const marcarPapel = (papel: UserRole) => {
    const ids = contacts.filter((c) => c.role === papel).map((c) => c.id);
    const todosMarcados = ids.length > 0 && ids.every((id) => selectedIds.includes(id));
    setSelectedIds((prev) =>
      todosMarcados ? prev.filter((id) => !ids.includes(id)) : [...new Set([...prev, ...ids])],
    );
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedIds.length === 0 || !message.trim()) return;
    setLoading(true);
    try {
      await onSendBulk(selectedIds, message.trim());
      setMessage('');
      setSelectedIds([]);
      onClose();
    } catch (err: any) {
      toast.error(`Não foi possível enviar: ${err.message || err}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div id="bulk-send-modal" className="fixed inset-0 z-50 flex items-center justify-center bg-ink-950/60 p-4">
      <motion.div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="bulk-send-title"
        tabIndex={-1}
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.2 }}
        className="flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-cream-250 bg-cream-100 shadow-2xl dark:border-ink-800 dark:bg-ink-950"
      >
        <div className="flex items-start justify-between gap-3 border-b border-gray-150 bg-cream-200 p-5 dark:border-ink-800 dark:bg-ink-900">
          <div>
            <h2 id="bulk-send-title" className="font-serif text-lg font-semibold text-ink-900 dark:text-cream-100">
              Enviar mensagem em massa
            </h2>
            <p className="mt-0.5 text-2xs text-muted-strong">
              Cada pessoa recebe a mensagem na sua conversa. {contacts.length} contactos disponíveis.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="rounded-full p-1 text-muted-strong transition-colors hover:bg-cream-100 dark:hover:bg-ink-950 cursor-pointer border-0 bg-transparent"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-col gap-3 border-b border-gray-150 bg-cream-100 p-4 dark:border-ink-800 dark:bg-ink-950">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-muted-strong" aria-hidden="true" />
            <input
              type="text"
              placeholder="Pesquisar nome, e-mail ou turma..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Pesquisar destinatário"
              className="w-full rounded-full border border-gray-250 bg-cream-200 py-2 pl-9 pr-4 text-sm text-ink-900 placeholder:text-muted-strong focus:border-gold-600 focus:ring-2 focus:ring-gold-600/20 dark:border-ink-800 dark:bg-ink-900 dark:text-cream-100"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {PAPEIS.map((papel) => {
              const total = contacts.filter((c) => c.role === papel).length;
              if (total === 0) return null;
              const marcados = contacts.filter((c) => c.role === papel && selectedIds.includes(c.id)).length;
              return (
                <button
                  key={papel}
                  type="button"
                  onClick={() => marcarPapel(papel)}
                  aria-pressed={marcados === total}
                  className={`rounded-full border px-3 py-1 text-2xs font-mono uppercase transition-colors cursor-pointer ${
                    marcados === total
                      ? 'border-gold-600 bg-gold-600 text-ink-900'
                      : 'border-gray-250 bg-transparent text-muted-strong hover:bg-cream-200 dark:border-ink-800 dark:hover:bg-ink-900'
                  }`}
                >
                  {roleLabel(papel)}s · {marcados}/{total}
                </button>
              );
            })}
            <button
              type="button"
              onClick={marcarTodosFiltrados}
              className="ml-auto text-2xs font-semibold text-gold-600 hover:underline bg-transparent border-0 cursor-pointer"
            >
              {todosFiltradosMarcados ? 'Desmarcar visíveis' : 'Seleccionar visíveis'}
            </button>
          </div>
        </div>

        <div className="max-h-[30vh] flex-1 overflow-y-auto bg-cream-100 p-2 dark:bg-ink-950">
          {filtrados.length === 0 ? (
            <p className="py-6 text-center text-xs text-muted-strong">Nenhum contacto encontrado.</p>
          ) : (
            filtrados.map((c) => {
              const isSelected = selectedIds.includes(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => toggle(c.id)}
                  aria-pressed={isSelected}
                  className={`mt-1 flex w-full items-center justify-between rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                    isSelected
                      ? 'border-gold-600/30 bg-cream-200 dark:bg-ink-900'
                      : 'border-transparent bg-transparent hover:bg-cream-200 dark:hover:bg-ink-900'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-3">
                    {c.foto_perfil ? (
                      <img src={c.foto_perfil} alt="" width={36} height={36} className="h-9 w-9 rounded-full object-cover" referrerPolicy="no-referrer" />
                    ) : (
                      <span aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-full border border-gold-600/20 bg-cream-200 text-sm font-bold text-gold-600 dark:bg-ink-900">
                        {c.nome_completo.charAt(0).toUpperCase()}
                      </span>
                    )}
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold leading-snug text-ink-900 dark:text-cream-100">
                        {c.nome_completo}
                      </span>
                      <span className="mt-0.5 block truncate text-2xs text-muted-strong">
                        {roleLabel(c.role as UserRole)}
                        {c.turmas && c.turmas.length > 0 ? ` · ${c.turmas.join(' · ')}` : ''}
                      </span>
                    </span>
                  </span>
                  <span
                    aria-hidden="true"
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-all ${
                      isSelected ? 'border-gold-600 bg-gold-600 text-ink-900' : 'border-neutral-400/50 dark:border-slate-700'
                    }`}
                  >
                    {isSelected && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                  </span>
                </button>
              );
            })
          )}
        </div>

        <form onSubmit={handleSend} className="border-t border-gray-150 bg-cream-200 p-4 dark:border-ink-800 dark:bg-ink-900">
          <div className="mb-2 flex items-center justify-between px-1 text-2xs text-muted-strong">
            <span>{selectedIds.length} destinatário(s) seleccionado(s)</span>
          </div>
          <div className="flex gap-2">
            <label htmlFor="mensagem-massa" className="sr-only">
              Mensagem a enviar a todos os destinatários
            </label>
            <textarea
              id="mensagem-massa"
              required
              rows={2}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Escreva a mensagem para enviar a todos..."
              className="flex-1 resize-none rounded-2xl border border-gray-250 bg-cream-100 p-3 text-sm text-ink-900 placeholder:text-muted-strong focus:border-gold-600 focus:ring-2 focus:ring-gold-600/20 dark:border-ink-750 dark:bg-ink-950 dark:text-cream-100"
            />
            <button
              type="submit"
              disabled={selectedIds.length === 0 || !message.trim() || loading}
              aria-label="Enviar mensagem em massa"
              className="self-end rounded-2xl border-0 bg-gold-600 p-3 text-ink-900 shadow-sm transition-all hover:bg-gold-500 hover:shadow-lg disabled:opacity-50 cursor-pointer flex items-center justify-center"
            >
              <Send className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
