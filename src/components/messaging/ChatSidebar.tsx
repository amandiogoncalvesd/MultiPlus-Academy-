import React from 'react';
import { MessageSquare, Megaphone, Plus, Search, Loader2, Users } from 'lucide-react';
import { ChatPartner } from '../../types/chat.types';
import StatusDot from '../dashboard/StatusDot';
import { roleLabel } from '../../lib/messaging/permissions';
import type { UserRole } from '../../types';

/** Um contacto que o servidor diz que podemos contactar. */
export interface SidebarContact {
  id: string;
  email: string;
  nome_completo: string;
  role: UserRole;
  foto_perfil?: string | null;
  turmas?: string[];
}

interface ChatSidebarProps {
  partners: ChatPartner[];
  activePartner: ChatPartner | null;
  onSelectPartner: (partner: ChatPartner) => void;
  onShowNewModal: () => void;
  onShowBulkModal: () => void;
  searchQuery: string;
  onSearchChange: (val: string) => void;
  loading: boolean;
  role: 'ADMIN' | 'PROFESSOR' | 'ALUNO';
  currentUserId: string;
  /** Todos os que podemos contactar, mesmo sem conversa iniciada. */
  contacts: SidebarContact[];
  onSelectContact: (contact: SidebarContact) => void;
}

export const ChatSidebar: React.FC<ChatSidebarProps> = ({
  partners,
  activePartner,
  onSelectPartner,
  onShowNewModal,
  onShowBulkModal,
  searchQuery,
  onSearchChange,
  loading,
  role,
  currentUserId,
  contacts,
  onSelectContact
}) => {
  const busca = searchQuery.toLowerCase();
  const filtered = partners.filter(p =>
    p.nome_completo.toLowerCase().includes(busca)
  );

  // Quem ainda não tem conversa aberta. Aparece na lista porque o pedido era
  // este: a qualquer momento ter à vista todos os que se podem contactar, e não
  // só os que já escreveram.
  const contactosSemConversa = contacts.filter(
    (c) =>
      !partners.some((p) => p.id === c.id) &&
      (c.nome_completo.toLowerCase().includes(busca) ||
        c.email.toLowerCase().includes(busca)),
  );

  return (
    <div className={`min-h-0 w-full md:w-96 md:max-w-[42%] border-r border-gray-150 dark:border-ink-800 flex flex-col h-full bg-cream-100/40 dark:bg-ink-900/40 relative ${activePartner ? 'hidden md:flex' : 'flex'}`}>
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gold-600/30 to-transparent pointer-events-none" />
      
      {/* Sidebar Header with controls */}
      <div className="p-4 border-b border-gray-150 dark:border-ink-800 bg-cream-100/80 dark:bg-ink-900 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h3 className="font-serif font-semibold tracking-tight text-ink-900 dark:text-cream-100 text-lg flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-gold-600" />
            Mensagens
          </h3>
          <div className="flex gap-1.5">
            {role === 'ADMIN' && (
              <button
                onClick={onShowBulkModal}
                title="Envio em massa" aria-label="Abrir envio em massa"
                className="p-1.5 rounded-full hover:bg-cream-200 dark:hover:bg-ink-800 text-gold-600 transition-colors border border-gold-600/20 bg-transparent cursor-pointer"
              >
                <Megaphone className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={onShowNewModal}
              className="p-1.5 rounded-full bg-gradient-to-r from-gold-600 to-gold-500 hover:shadow-md hover:scale-105 text-white transition-all border-0 cursor-pointer flex items-center justify-center"
              title="Nova Conversa" aria-label="Iniciar nova conversa"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Search Bar Input */}
        <div className="relative">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-muted-strong" />
          <input
            type="text"
            placeholder="Pesquisar conversa..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full pl-9 pr-4 py-1.5 border border-gray-250 dark:border-ink-850 rounded-full text-xs focus:ring-2 focus:ring-gold-600/20 focus:border-gold-600 bg-cream-200 dark:bg-ink-950/40 text-ink-900 dark:text-cream-100 placeholder:text-muted-strong"
          />
        </div>
      </div>

      {/* Partners List container */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1 scrollbar-thin">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-12 text-muted-strong gap-2">
            <Loader2 className="w-6 h-6 animate-spin text-gold-600" />
            <span className="text-xs">A carregar conversas...</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 px-4">
            <MessageSquare className="w-8 h-8 text-muted-strong mx-auto mb-2" />
            <p className="text-xs text-muted-strong">Nenhuma conversa ativa.</p>
            <button
              onClick={onShowNewModal}
              className="text-xs text-gold-600 font-semibold hover:underline mt-2 flex items-center gap-1 mx-auto bg-transparent border-0 cursor-pointer"
            >
              Iniciar uma conversa
            </button>
          </div>
        ) : (
          filtered.map((p) => {
            const isSelected = activePartner?.id === p.id;
            const isOnline = p.status === 'ONLINE' || p.status === 'TYPING';

            return (
              <button
                key={p.id}
                onClick={() => onSelectPartner(p)}
                className={`w-full flex items-center gap-3 p-3 rounded-2xl transition-all text-left border-0 cursor-pointer relative ${
                  isSelected
                    ? 'bg-gradient-to-r from-gold-600 to-gold-500 text-white shadow-md font-bold'
                    : 'hover:bg-cream-200/80 dark:hover:bg-ink-800 bg-cream-150/40 dark:bg-ink-900/20 border border-gray-150/40 dark:border-ink-800/40 text-ink-900 dark:text-cream-100'
                }`}
              >
                {/* Avatar with Status Circle Indicator */}
                <div className="relative shrink-0">
                  {p.foto_perfil ? (
                    <img
                      src={p.foto_perfil}
                      alt={p.nome_completo}
                      className="w-10 h-10 rounded-full object-cover shadow-sm"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center font-bold border text-sm shadow-xs ${
                        isSelected
                          ? 'bg-white/20 border-white/45 text-white'
                          : 'bg-cream-200 dark:bg-ink-850 border-gold-600/20 text-gold-600'
                      }`}
                    >
                      {p.nome_completo.charAt(0).toUpperCase()}
                    </div>
                  )}

                  {/* Presença: o ponto verde é decoração, por isso carrega o
                      texto que faltava — sem ele a cor era a única informação. */}
                  {isOnline && (
                    <>
                      <StatusDot status="online" size="md" className="absolute right-0 bottom-0 ring-2 ring-white dark:ring-ink-900" />
                      <span className="sr-only">, em linha</span>
                    </>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-semibold truncate leading-none mb-1">
                      {p.nome_completo}
                    </h4>
                    {p.lastMessage && (
                      <span
                        className={`text-xs font-mono ${
                          isSelected ? 'text-white/60' : 'text-muted-strong'
                        }`}
                      >
                        {new Date(p.lastMessage.created_at).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    )}
                  </div>

                  <p
                    className={`text-xs truncate ${
                      isSelected ? 'text-white/80' : 'text-muted-strong dark:text-cream-100/60'
                    }`}
                  >
                    {p.status === 'TYPING' ? (
                      <span className="text-emerald-500 dark:text-gold-400 font-bold animate-pulse">A escrever...</span>
                    ) : p.lastMessage ? (
                      p.lastMessage.deleted_at ? (
                        <span className="italic opacity-60">🚫 Mensagem eliminada</span>
                      ) : (
                        p.lastMessage.texto
                      )
                    ) : (
                      'Comece a conversar!'
                    )}
                  </p>
                </div>

                {/* Unread badge count if any */}
                {p.unreadCount > 0 && (
                  <div className="w-5 h-5 rounded-full bg-rose-500 text-white flex items-center justify-center text-xs font-bold shrink-0 animate-bounce">
                    {p.unreadCount}
                  </div>
                )}
              </button>
            );
          })
        )}

        {/* Contactos sem conversa aberta: a lista de quem se pode contactar,
            visível sem ter de abrir o modal «Nova conversa». */}
        {!loading && contactosSemConversa.length > 0 && (
          <div className="mt-3 border-t border-gray-150 pt-3 dark:border-ink-800">
            <h4 className="mb-1 flex items-center gap-1.5 px-2 text-2xs font-mono uppercase tracking-wide text-muted-strong">
              <Users size={12} aria-hidden="true" />
              Pode escrever a
              <span className="ml-auto tabular-nums">{contactosSemConversa.length}</span>
            </h4>
            {contactosSemConversa.slice(0, 6).map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => onSelectContact(c)}
                className="w-full rounded-2xl border border-transparent bg-transparent p-2.5 text-left transition-all hover:bg-cream-200/80 dark:hover:bg-ink-800"
              >
                <span className="flex items-center gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-gold-600/20 bg-cream-200 text-xs font-bold text-gold-600 dark:bg-ink-850">
                    {c.nome_completo.charAt(0).toUpperCase()}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-ink-900 dark:text-cream-100">
                      {c.nome_completo}
                    </span>
                    <span className="block truncate text-2xs text-muted-strong">
                      {roleLabel(c.role)}
                      {c.turmas && c.turmas.length > 0 ? ` · ${c.turmas.join(' · ')}` : ''}
                    </span>
                  </span>
                </span>
              </button>
            ))}
            {contactosSemConversa.length > 6 && (
              <button
                type="button"
                onClick={onShowNewModal}
                className="mt-1 w-full rounded-xl px-2 py-1.5 text-left text-2xs font-semibold text-gold-600 hover:underline bg-transparent border-0 cursor-pointer"
              >
                Ver os {contactosSemConversa.length} contactos
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
