import React, { useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { motion } from 'motion/react';
import { useDialog } from '../../hooks/useDialog';
import { denialHint, roleLabel } from '../../lib/messaging/permissions';
import type { UserRole } from '../../types';

interface Contact {
  id: string;
  email: string;
  nome_completo: string;
  role: string;
  foto_perfil?: string | null;
  /** Turmas e cursos em comum com quem está a ver a lista. */
  turmas?: string[];
}

interface NewConversationModalProps {
  contacts: Contact[];
  /** Decide o texto do estado vazio: cada papel alcança gente diferente. */
  role: UserRole;
  onClose: () => void;
  onSelect: (contact: Contact) => void;
}

const ORDEM: Record<string, number> = { ADMIN: 0, PROFESSOR: 1, ALUNO: 2 };

/**
 * Quem se pode contactar, agrupado por papel.
 *
 * A lista vem de `messaging_contacts()` — já sem quem não pode receber. Agrupar
 * por papel não é decoração: com 200 alunos, «alunos da minha turma» e
 * «administração» são coisas diferentes, e a pessoa procura uma delas primeiro.
 */
export default function NewConversationModal({ contacts, role, onClose, onSelect }: NewConversationModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  useDialog(true, onClose, panelRef);
  const [search, setSearch] = useState('');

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

  const grupos = useMemo(() => {
    const porPapel = new Map<string, Contact[]>();
    for (const contacto of filtrados) {
      const lista = porPapel.get(contacto.role) ?? [];
      lista.push(contacto);
      porPapel.set(contacto.role, lista);
    }
    return [...porPapel.entries()].sort(([a], [b]) => (ORDEM[a] ?? 9) - (ORDEM[b] ?? 9));
  }, [filtrados]);

  return (
    <div id="new-conv-modal" className="fixed inset-0 z-50 flex items-center justify-center bg-ink-950/60 p-4">
      <motion.div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-conv-title"
        tabIndex={-1}
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.2 }}
        className="flex max-h-[85vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-cream-250 bg-cream-100 shadow-2xl dark:border-ink-800 dark:bg-ink-950"
      >
        <div className="p-5 border-b border-gray-150 dark:border-ink-800 flex items-start justify-between gap-3 bg-cream-200 dark:bg-ink-900">
          <div>
            <h2 id="new-conv-title" className="font-serif text-lg font-semibold text-ink-900 dark:text-cream-100">
              Nova conversa
            </h2>
            <p className="mt-0.5 text-2xs text-muted-strong">
              {contacts.length === 0
                ? 'Sem contactos disponíveis'
                : `${contacts.length} ${contacts.length === 1 ? 'pessoa' : 'pessoas'} ao seu alcance`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="rounded-full p-1 text-muted-strong transition-colors hover:bg-cream-100 dark:hover:bg-ink-950 cursor-pointer border-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-4 border-b border-gray-150 dark:border-ink-800 bg-cream-100 dark:bg-ink-950">
          <div className="relative">
            <Search className="absolute left-3 top-3 w-4 h-4 text-muted-strong" aria-hidden="true" />
            <input
              type="text"
              placeholder="Pesquisar nome, e-mail ou turma..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Pesquisar contacto"
              className="w-full pl-9 pr-4 py-2 border border-gray-250 dark:border-ink-800 rounded-full text-xs focus:ring-2 focus:ring-gold-600/20 focus:border-gold-600 transition-all bg-cream-200 dark:bg-ink-900 text-ink-900 dark:text-cream-100 placeholder:text-muted-strong"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2 bg-cream-100 dark:bg-ink-950">
          {contacts.length === 0 ? (
            <div className="px-4 py-8 text-center">
              <p className="text-sm font-semibold text-ink-900 dark:text-cream-100">
                Ainda não tem a quem escrever.
              </p>
              <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-muted-strong">
                {denialHint(role)}
              </p>
            </div>
          ) : filtrados.length === 0 ? (
            <div className="px-4 py-8 text-center">
              <p className="text-sm font-semibold text-ink-900 dark:text-cream-100">
                Nenhum contacto corresponde a «{search}».
              </p>
              <p className="mt-1 text-xs text-muted-strong">Apague a pesquisa para ver a lista inteira.</p>
            </div>
          ) : (
            grupos.map(([papel, lista]) => (
              <section key={papel} className="mb-2">
                <h3 className="px-3 pb-1 pt-2 text-2xs font-mono uppercase tracking-wide text-muted-strong">
                  {roleLabel(papel as UserRole)}
                  <span className="ml-1.5 tabular-nums">({lista.length})</span>
                </h3>
                {lista.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onSelect(c)}
                    className="w-full flex items-center gap-3 p-3 hover:bg-cream-200 dark:hover:bg-ink-900 rounded-xl transition-all text-left border-0 cursor-pointer"
                  >
                    {c.foto_perfil ? (
                      <img src={c.foto_perfil} alt="" className="w-10 h-10 rounded-full object-cover" width={40} height={40} referrerPolicy="no-referrer" />
                    ) : (
                      <span aria-hidden="true" className="w-10 h-10 rounded-full bg-cream-200 dark:bg-ink-900 flex items-center justify-center text-gold-600 border border-gold-600/20 font-bold">
                        {c.nome_completo.charAt(0).toUpperCase()}
                      </span>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold leading-snug text-ink-900 dark:text-cream-100">
                        {c.nome_completo}
                      </span>
                      <span className="mt-0.5 block truncate text-2xs text-muted-strong">
                        {c.turmas && c.turmas.length > 0 ? c.turmas.join(' · ') : c.email}
                      </span>
                    </span>
                  </button>
                ))}
              </section>
            ))
          )}
        </div>
      </motion.div>
    </div>
  );
}
