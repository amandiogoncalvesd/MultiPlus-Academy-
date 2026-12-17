import React, { useRef, useState } from 'react';
import { Search, X, User } from 'lucide-react';
import { motion } from 'motion/react';
import { useDialog } from '../../hooks/useDialog';
import { denialHint } from '../../lib/messaging/permissions';
import type { UserRole } from '../../types';

interface Contact {
  id: string;
  email: string;
  nome_completo: string;
  role: string;
  foto_perfil?: string;
}

interface NewConversationModalProps {
  contacts: Contact[];
  /** Decide o texto do estado vazio: cada papel alcança gente diferente. */
  role: UserRole;
  onClose: () => void;
  onSelect: (contact: Contact) => void;
}

export default function NewConversationModal({ contacts, role, onClose, onSelect }: NewConversationModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  useDialog(true, onClose, panelRef);
  const [search, setSearch] = useState('');

  const filtered = contacts.filter(c =>
    c.nome_completo.toLowerCase().includes(search.toLowerCase()) ||
    c.email.toLowerCase().includes(search.toLowerCase())
  );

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
        <div className="p-5 border-b border-gray-150 dark:border-ink-800 flex items-center justify-between bg-cream-200 dark:bg-ink-900">
          <h2 id="new-conv-title" className="font-serif text-lg font-semibold text-ink-900 dark:text-cream-100">Nova conversa</h2>
          <button onClick={onClose} className="p-1 rounded-full hover:bg-cream-100 dark:hover:bg-ink-950 transition-colors border-0 cursor-pointer text-muted-strong">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 border-b border-gray-150 dark:border-ink-800 bg-cream-100 dark:bg-ink-950">
          <div className="relative">
            <Search className="absolute left-3 top-3 w-4 h-4 text-muted-strong" />
            <input
              type="text"
              placeholder="Pesquisar contacto..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-gray-250 dark:border-ink-800 rounded-full text-xs focus:ring-2 focus:ring-gold-600/20 focus:border-gold-600 transition-all bg-cream-200 dark:bg-ink-900 text-ink-900 dark:text-cream-100 placeholder:text-muted-strong"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2 bg-cream-100 dark:bg-ink-950 divide-y divide-gray-200/40 dark:divide-ink-800/40">
          {contacts.length === 0 ? (
            <div className="px-4 py-8 text-center">
              <p className="text-sm font-semibold text-ink-900 dark:text-cream-100">
                Ainda não tem a quem escrever.
              </p>
              <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-muted-strong">
                {denialHint(role)}
              </p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="px-4 py-8 text-center">
              <p className="text-sm font-semibold text-ink-900 dark:text-cream-100">
                Nenhum contacto corresponde a «{search}».
              </p>
              <p className="mt-1 text-xs text-muted-strong">Apague a pesquisa para ver a lista inteira.</p>
            </div>
          ) : (
            filtered.map((c) => (
              <button
                key={c.id}
                onClick={() => onSelect(c)}
                className="w-full flex items-center gap-3 p-3 hover:bg-cream-200 dark:hover:bg-ink-900 rounded-xl transition-all text-left border-0 cursor-pointer"
              >
                {c.foto_perfil ? (
                  <img src={c.foto_perfil} alt={c.nome_completo} className="w-10 h-10 rounded-full object-cover" width={40} height={40} referrerPolicy="no-referrer" />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-cream-200 dark:bg-ink-900 flex items-center justify-center text-gold-600 border border-gold-600/20 font-bold">
                    {c.nome_completo.charAt(0).toUpperCase()}
                  </div>
                )}
                <div>
                  <h4 className="text-sm font-semibold text-ink-900 dark:text-cream-100 leading-snug">{c.nome_completo}</h4>
                  <p className="text-xs text-muted-strong leading-none mt-0.5 capitalize">{c.role.toLowerCase()}</p>
                </div>
              </button>
            ))
          )}
        </div>
      </motion.div>
    </div>
  );
}
