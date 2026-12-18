import React, { useState, useEffect, useRef, useCallback } from 'react';
import { supabase } from '../../lib/supabase/client';
import { useAuth } from '../auth/AuthProvider';
import { messageService, SupabaseMessage, AllowedContact } from '../../services/supabase/messageService';
import { presenceService } from '../../services/supabase/presenceService';
import NewConversationModal from './NewConversationModal';
import BulkSendModal from './BulkSendModal';
import { 
  AlertCircle, Trash2, MessageSquare
} from 'lucide-react';
import { ChatSidebar } from './ChatSidebar';
import { ChatWindow } from './ChatWindow';
import { ChatInput } from './ChatInput';
import { ChatMessage, ChatPartner, ChatTheme } from '../../types/chat.types';
import { toast } from '../ui/Toast';

interface ChatShellProps {
  role: 'ADMIN' | 'PROFESSOR' | 'ALUNO';
}

const DEFAULT_THEME: ChatTheme = {
  id: 'multiplus_light',
  name: 'MultiPlus Classic',
  isDark: false,
  colors: {
    bgPrimary: '#F8F6F3',
    bgSecondary: '#FFFFFF',
    bgTertiary: '#F0EDE8',
    bgOverlay: 'rgba(10, 46, 93, 0.45)',
    bubbleMe: 'linear-gradient(135deg, #0B1629 0%, #A16207 100%)',
    bubbleMeText: '#FFFFFF',
    bubbleOther: '#FFFFFF',
    bubbleOtherText: '#1A1A2E',
    bubbleReply: 'rgba(10, 46, 93, 0.08)',
    bubbleReplyBorder: '#A16207',
    online: '#22C55E',
    offline: '#9CA3AF',
    typing: '#A16207',
    unread: '#EF4444',
    hover: 'rgba(200, 155, 60, 0.08)',
    selected: 'rgba(200, 155, 60, 0.15)',
    danger: '#EF4444',
    success: '#22C55E',
    textPrimary: '#0B1629',
    textSecondary: '#4A5568',
    textMuted: '#A0AEC0',
    textLink: '#A16207',
    border: '#E2E8F0',
    borderLight: '#F1F5F9',
    scrollbarTrack: 'transparent',
    scrollbarThumb: '#CBD5E1',
  },
  shadows: {
    bubble: '0 1px 2px rgba(0,0,0,0.08)',
    modal: '0 25px 50px -12px rgba(10, 46, 93, 0.25)',
    sidebar: '4px 0 24px rgba(10, 46, 93, 0.06)',
  },
  borderRadius: {
    bubble: '18px',
    button: '12px',
    modal: '24px',
    avatar: '50%',
  }
};

export default function ChatShell({ role }: ChatShellProps) {
  const { user } = useAuth();
  const [partners, setPartners] = useState<ChatPartner[]>([]);
  const [allowedContacts, setAllowedContacts] = useState<AllowedContact[]>([]);
  const [activePartner, setActivePartner] = useState<ChatPartner | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [attachments, setAttachments] = useState<File[]>([]);
  
  const [searchQuery, setSearchQuery] = useState('');
  const [showNewModal, setShowNewModal] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  // Advanced contextual and interactive states
  const [editingMessage, setEditingMessage] = useState<ChatMessage | null>(null);
  const [replyingToMessage, setReplyingToMessage] = useState<ChatMessage | null>(null);
  const [deletedForMeIds, setDeletedForMeIds] = useState<string[]>([]);
  const [conversationClearTimestamp, setConversationClearTimestamp] = useState<string | null>(null);
  
  // Clean custom modaling confirmations
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [messageToDelete, setMessageToDelete] = useState<ChatMessage | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Helper mapper to convert flat DBMessage representation to rich ChatMessage
  const mapDBMessageToChatMessage = useCallback((dbMsg: SupabaseMessage, rawList: SupabaseMessage[] = []): ChatMessage => {
    const replyToMsg = dbMsg.reply_to_message_id 
      ? rawList.find(x => x.id === dbMsg.reply_to_message_id) 
      : null;

    return {
      id: dbMsg.id,
      senderId: dbMsg.sender_id,
      receiverId: dbMsg.receiver_id,
      text: dbMsg.texto,
      lido: dbMsg.lido,
      createdAt: dbMsg.created_at,
      editedAt: dbMsg.edited_at,
      deletedAt: dbMsg.deleted_at,
      replyToId: dbMsg.reply_to_message_id,
      replyTo: replyToMsg ? {
        id: replyToMsg.id,
        senderId: replyToMsg.sender_id,
        receiverId: replyToMsg.receiver_id,
        text: replyToMsg.texto,
        lido: replyToMsg.lido,
        createdAt: replyToMsg.created_at,
        deletedAt: replyToMsg.deleted_at,
        status: replyToMsg.lido ? 'READ' : 'SENT'
      } as ChatMessage : null,
      status: dbMsg.status as any || (dbMsg.lido ? 'READ' : 'SENT'),
      media: (dbMsg as any).chat_media || null,
      reactions: JSON.parse(localStorage.getItem(`local_reactions_${dbMsg.id}`) || '[]')
    };
  }, []);

  // O parceiro activo muda a cada mensagem lida; o canal não deve ser
  // reconstruído por isso. O ref guarda o id para o handler de presença.
  const activePartnerIdRef = useRef<string | undefined>(activePartner?.id);
  activePartnerIdRef.current = activePartner?.id;

  // 1. Load initial channels and allowed contacts
  const loadInitialData = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    try {
      const parts = await messageService.getConversationPartners(user.id);
      setPartners(parts);
      const allowed = await messageService.getAllowedContacts(user.id);
      setAllowedContacts(allowed);
    } catch (err) {
      console.error('Erro ao carregar conversas e contactos:', err);
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    void loadInitialData();
  }, [loadInitialData]);

  // 2. Real-time sub channels to sync messages and presence indicators
  useEffect(() => {
    if (!user?.id) return;

    // Listen to messaging changes
    const channel = supabase
      .channel('messages-realtime-whatsapp')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'messages' },
        async (payload: any) => {
          const eventType = payload.eventType;
          const newMsg = payload.new as SupabaseMessage;

          if (eventType === 'INSERT') {
            if (newMsg.receiver_id === user.id || newMsg.sender_id === user.id) {
              const partnerId = activePartnerIdRef.current;
              if (
                partnerId &&
                (newMsg.sender_id === partnerId || newMsg.receiver_id === partnerId)
              ) {
                const localClearVal = localStorage.getItem(`chat_clear_${user.id}_${partnerId}`);
                const localDeleted = JSON.parse(localStorage.getItem(`chat_deleted_for_me_${user.id}_${partnerId}`) || '[]');
                
                if (localClearVal && new Date(newMsg.created_at).getTime() <= new Date(localClearVal).getTime()) {
                  return;
                }
                if (localDeleted.includes(newMsg.id)) {
                  return;
                }

                setMessages((prev) => {
                  if (prev.some((m) => m.id === newMsg.id)) return prev;
                  // Map raw DBMessage to rich ChatMessage
                  const mapped = mapDBMessageToChatMessage(newMsg, prev as any);
                  return [...prev, mapped];
                });

                if (newMsg.receiver_id === user.id) {
                  try {
                    await messageService.markAsRead(newMsg.id);
                  } catch (err) {
                    console.error('Failed to mark message as read', err);
                  }
                }
              }

              // Refresh contact cards
              try {
                const updatedParts = await messageService.getConversationPartners(user.id);
                setPartners(updatedParts);
              } catch (err) {
                console.error('Error refreshing partners', err);
              }
            }
          }
          
          if (eventType === 'UPDATE') {
            if (
              activePartnerIdRef.current &&
              (newMsg.sender_id === activePartnerIdRef.current ||
                newMsg.receiver_id === activePartnerIdRef.current)
            ) {
              setMessages((prev) =>
                prev.map((m) => {
                  if (m.id === newMsg.id) {
                    return {
                      ...m,
                      text: newMsg.texto,
                      editedAt: newMsg.edited_at,
                      deletedAt: newMsg.deleted_at,
                      status: newMsg.status as any || (newMsg.lido ? 'READ' : 'SENT')
                    };
                  }
                  return m;
                })
              );
            }
            
            // Refresh conversation partners
            try {
              const updatedParts = await messageService.getConversationPartners(user.id);
              setPartners(updatedParts);
            } catch (err) {
              console.error('Error refreshing partners', err);
            }
          }
        }
      )
      .subscribe();

    // Listen to real-time typing events from partners
    const unsubTyping = presenceService.subscribeToTyping(user.id, (event) => {
      setPartners((prev) =>
        prev.map((p) => {
          if (p.id === event.userId) {
            return {
              ...p,
              status: event.isTyping ? 'TYPING' : 'ONLINE'
            };
          }
          return p;
        })
      );
      
      if (activePartnerIdRef.current && activePartnerIdRef.current === event.userId) {
        setActivePartner((prev) => prev ? { ...prev, status: event.isTyping ? 'TYPING' : 'ONLINE' } : null);
      }
    });

    return () => {
      supabase.removeChannel(channel);
      unsubTyping();
    };
  }, [user?.id, mapDBMessageToChatMessage]);

  // 3. Sync and fetch active conversation history
  const loadConversationHistory = useCallback(async () => {
    if (!user?.id || !activePartner) return;
    try {
      const clearTimestamp = await messageService.getConversationClearTimestamp(user.id, activePartner.id);
      setConversationClearTimestamp(clearTimestamp);

      const deletedForMeKey = `chat_deleted_for_me_${user.id}_${activePartner.id}`;
      const localDeleted = JSON.parse(localStorage.getItem(deletedForMeKey) || '[]');
      setDeletedForMeIds(localDeleted);

      // Usar getMessagesPaginated em vez de carregar todas as mensagens
      const { messages: conversationMsgs } = await messageService.getMessagesPaginated(
        user.id,
        activePartner.id,
        undefined,
        200 // Carregar até 200 mensagens iniciais
      );

      let filtered = [...conversationMsgs];

      if (clearTimestamp) {
        filtered = filtered.filter(
          (m) => new Date(m.created_at).getTime() > new Date(clearTimestamp).getTime()
        );
      }

      if (localDeleted.length > 0) {
        filtered = filtered.filter((m) => !localDeleted.includes(m.id));
      }

      // Map DBMessage structures to rich ChatMessage types
      const mappedList = filtered.map(m => mapDBMessageToChatMessage(m, conversationMsgs));
      const sorted = mappedList.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
      
      setMessages(sorted);

      // Mark unread incoming messages as read
      const unreadIncoming = sorted.filter((m) => m.receiverId === user.id && m.status !== 'READ');
      if (unreadIncoming.length > 0) {
        await Promise.all(unreadIncoming.map((m) => messageService.markAsRead(m.id)));
        const updatedParts = await messageService.getConversationPartners(user.id);
        setPartners(updatedParts);
      }
    } catch (err) {
      console.error('Error loading conversation:', err);
    }
  }, [activePartner, user?.id, mapDBMessageToChatMessage]);

  useEffect(() => {
    void loadConversationHistory();
  }, [loadConversationHistory]);

  // Broadcast typing event when writing text
  const handleTypingBroadcast = () => {
    if (!user?.id || !activePartner) return;
    
    // Broadcast active writing status
    presenceService.broadcastTyping(user.id, activePartner.id, true);

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      if (user?.id && activePartner) {
        presenceService.broadcastTyping(user.id, activePartner.id, false);
      }
    }, 2500);
  };

  // Handle Send or edit Message
  const handleSend = async (e: React.FormEvent, files?: File[]) => {
    e.preventDefault();
    const pendingAttachments = files ?? attachments;
    if (!user?.id || !activePartner || (!inputText.trim() && pendingAttachments.length === 0) || sending) return;

    setSending(true);
    const textToSend = inputText.trim();
    setInputText('');
    setAttachments([]);

    // Stop writing broadcast immediately
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    presenceService.broadcastTyping(user.id, activePartner.id, false);

    try {
      if (editingMessage) {
        await messageService.editMessage(editingMessage.id, textToSend);
        setMessages((prev) =>
          prev.map((m) =>
            m.id === editingMessage.id
              ? { ...m, text: textToSend, editedAt: new Date().toISOString() }
              : m
          )
        );
        setEditingMessage(null);
      } else {
        const responseMsg = await messageService.sendMessage({
          senderId: user.id,
          receiverId: activePartner.id,
          texto: textToSend,
          replyToMessageId: replyingToMessage?.id || undefined,
          attachments: pendingAttachments.length ? pendingAttachments : undefined,
        });
        
        // Map response DBMessage to rich ChatMessage
        const mapped = mapDBMessageToChatMessage(responseMsg, messages as any);
        setMessages((prev) => [...prev, mapped]);
        setReplyingToMessage(null);

        // Update last message in partners list
        setPartners((prev) =>
          prev.map((p) =>
            p.id === activePartner.id
              ? { ...p, lastMessage: responseMsg }
              : p
          )
        );
      }
    } catch (err: any) {
      console.error('Error in handleSend:', err);
      setInputText(textToSend); // restore draft
      setAttachments(pendingAttachments);
    } finally {
      setSending(false);
    }
  };

  // Launch new chat conversation from contact modal select list
  // Aceita tanto a lista de contactos (com turmas) como um parceiro de conversa.
  const handleStartConversation = (
    contact: AllowedContact | ChatPartner | { id: string; email: string; nome_completo: string; role: any; foto_perfil?: string | null },
  ) => {
    setShowNewModal(false);
    const existing = partners.find((p) => p.id === contact.id);
    if (existing) {
      setActivePartner(existing);
    } else {
      const newPartner: ChatPartner = {
        id: contact.id,
        email: contact.email,
        nome_completo: contact.nome_completo,
        role: contact.role,
        foto_perfil: contact.foto_perfil ?? undefined,
        unreadCount: 0,
      };
      setPartners((prev) => [newPartner, ...prev]);
      setActivePartner(newPartner);
    }
  };

  // Envio em massa (só a administração chega aqui). Uma falha num destinatário
  // não deve esconder os que receberam: reporta-se a contagem, não um erro mudo.
  const handleSendBulk = async (targetIds: string[], text: string) => {
    if (!user?.id) return;
    const resultados = await Promise.allSettled(
      targetIds.map((tid) => messageService.sendMessage(user.id, tid, text)),
    );
    const falhas = resultados.filter((r) => r.status === 'rejected').length;

    const updatedParts = await messageService.getConversationPartners(user.id);
    setPartners(updatedParts);

    if (falhas === targetIds.length) {
      throw new Error('Nenhuma mensagem foi entregue.');
    }
    if (falhas > 0) {
      toast.error(`${falhas} de ${targetIds.length} mensagens não foram entregues.`);
    } else {
      toast.success(
        `Mensagem enviada a ${targetIds.length} ${targetIds.length === 1 ? 'pessoa' : 'pessoas'}.`,
      );
    }
  };

  // Handle local delete workflow (message hidden for me)
  const handleDeleteForMe = () => {
    if (!user?.id || !activePartner || !messageToDelete) return;
    messageService.deleteMessageForMe(user.id, messageToDelete.id, activePartner.id);
    
    // Remove from active scrolling viewport state
    setMessages((prev) => prev.filter((m) => m.id !== messageToDelete.id));
    setShowDeleteModal(false);
    setMessageToDelete(null);
  };

  // Handle global delete workflow (hard soft-delete wipe text)
  const handleDeleteForEveryone = async () => {
    if (!messageToDelete) return;
    try {
      await messageService.deleteMessageForEveryone(messageToDelete.id);
      setMessages((prev) =>
        prev.map((m) =>
          m.id === messageToDelete.id
            ? { ...m, text: 'Mensagem eliminada', deletedAt: new Date().toISOString() }
            : m
        )
      );
      setShowDeleteModal(false);
      setMessageToDelete(null);
    } catch (err: any) {
      console.error('Wipe for everyone error:', err);
    }
  };

  // Local-cleared conversation boundaries
  const handleClearConversation = async () => {
    if (!user?.id || !activePartner) return;
    try {
      await messageService.clearConversation(user.id, activePartner.id);
      setMessages([]);
      setConversationClearTimestamp(new Date().toISOString());
      setShowClearConfirm(false);
    } catch (err: any) {
      console.error('Clear conversation error:', err);
    }
  };

  // Handle local dynamic reactions logic
  const handleReactMessage = useCallback((msgId: string, emoji: string) => {
    if (!user?.id) return;
    
    const key = `local_reactions_${msgId}`;
    const reactions = JSON.parse(localStorage.getItem(key) || '[]');
    const existingIndex = reactions.findIndex((r: any) => r.userId === user.id && r.emoji === emoji);

    if (existingIndex >= 0) {
      reactions.splice(existingIndex, 1);
      messageService.removeReaction(msgId, user.id, emoji);
    } else {
      reactions.push({ id: Math.random().toString(), messageId: msgId, userId: user.id, emoji, userName: user.firstName });
      messageService.addReaction(msgId, user.id, emoji);
    }

    localStorage.setItem(key, JSON.stringify(reactions));

    // Update active state in viewport list
    setMessages((prev) =>
      prev.map((m) => (m.id === msgId ? { ...m, reactions } : m))
    );
  }, [user]);

  return (
    <div id="chat-shell" className="relative flex h-full min-h-0 overflow-hidden bg-cream-100/95 shadow-[0_20px_50px_rgba(10,46,93,0.08)] dark:bg-ink-950/80 dark:shadow-[0_20px_50px_rgba(0,0,0,0.35)] sm:rounded-3xl sm:border sm:border-gray-150 sm:dark:border-ink-800/85">
      
      {/* 1. Left Contact Sidebar View */}
      <ChatSidebar
        partners={partners}
        activePartner={activePartner}
        onSelectPartner={setActivePartner}
        onShowNewModal={() => setShowNewModal(true)}
        onShowBulkModal={() => setShowBulkModal(true)}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        loading={loading}
        role={role}
        currentUserId={user?.id || ''}
        contacts={allowedContacts}
        onSelectContact={handleStartConversation}
      />

      {/* 2. Main Active Chat Window */}
      <div className={`min-w-0 min-h-0 flex-1 flex flex-col bg-cream-100/30 dark:bg-ink-950/20 ${!activePartner ? 'hidden md:flex' : 'flex'}`}>
        {activePartner ? (
          <>
            <ChatWindow
              messages={messages}
              activePartner={activePartner}
              activeUserId={user?.id || ''}
              theme={DEFAULT_THEME}
              onClearConversation={() => setShowClearConfirm(true)}
              onReplyMessage={setReplyingToMessage}
              onEditMessage={(m) => {
                setEditingMessage(m);
                setInputText(m.text || '');
              }}
              onDeleteMessage={(m) => {
                setMessageToDelete(m);
                setShowDeleteModal(true);
              }}
              onReactMessage={handleReactMessage}
              onBack={() => setActivePartner(null)}
            />

            {/* Bottom active Chat Input */}
            <ChatInput
              inputText={inputText}
              onInputChange={setInputText}
              onSubmit={handleSend}
              attachments={attachments}
              onAttachmentsChange={setAttachments}
              editingMessage={editingMessage}
              onCancelEdit={() => {
                setEditingMessage(null);
                setInputText('');
              }}
              replyingToMessage={replyingToMessage}
              onCancelReply={() => setReplyingToMessage(null)}
              partnerName={activePartner.nome_completo}
              onTyping={handleTypingBroadcast}
            />
          </>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center p-8 text-muted-strong">
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-cream-200/60 p-10 text-center dark:bg-ink-900/40">
              <MessageSquare className="mb-3 h-10 w-10 stroke-1 text-accent" aria-hidden="true" />
              <p className="font-serif text-lg font-semibold text-ink-900 dark:text-cream-100">Escolha uma conversa</p>
              <p className="mt-1 max-w-xs text-sm leading-relaxed text-muted-strong">
                Escolha alguém na lista à esquerda — conversas antigas e pessoas que pode contactar — ou abra «Nova conversa».
              </p>
            </div>
          </div>
        )}
      </div>

      {/* 3. Safe Modal Confirmations */}
      {showClearConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-950/60 p-4">
          <div role="dialog" aria-modal="true" aria-labelledby="clear-chat-title" className="w-full max-w-sm space-y-4 rounded-2xl border border-border bg-cream-100 p-6 text-center shadow-xl dark:border-ink-800 dark:bg-ink-900">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-danger-soft text-danger-700">
              <AlertCircle size={24} aria-hidden="true" />
            </div>
            <div>
              <h2 id="clear-chat-title" className="font-serif text-base font-semibold text-ink-900 dark:text-cream-100">Limpar conversa?</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-strong">
                Isto vai ocultar todas as mensagens desta conversa do seu ecrã. O outro utilizador continuará a vê-las. Esta ação é irreversível.
              </p>
            </div>
            <div className="flex gap-2.5 pt-2">
              <button
                onClick={() => setShowClearConfirm(false)}
                className="flex-1 py-2 bg-cream-200 hover:bg-cream-250 dark:bg-ink-850 dark:hover:bg-ink-800 text-neutral-500 dark:text-cream-200 text-2xs ledger-secondary"
              >
                Cancelar
              </button>
              <button
                onClick={handleClearConversation}
                className="flex-grow py-2 bg-rose-600 hover:bg-rose-700 text-white text-2xs ledger-secondary"
              >
                Limpar Tudo
              </button>
            </div>
          </div>
        </div>
      )}

      {showDeleteModal && messageToDelete && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-cream-100 dark:bg-ink-900 border border-gray-200 dark:border-ink-800 rounded-3xl p-6 max-w-sm w-full text-center space-y-4 shadow-xl">
            <div className="w-12 h-12 rounded-full bg-rose-50 dark:bg-rose-950/20 text-rose-500 flex items-center justify-center mx-auto">
              <Trash2 size={24} />
            </div>
            <div>
              <h4 className="font-serif font-semibold text-ink-900 dark:text-cream-100 text-base">Apagar Mensagem?</h4>
              <p className="text-xs text-muted-strong mt-1 leading-relaxed truncate">
                "{messageToDelete.text}"
              </p>
            </div>
            <div className="flex flex-col gap-2 pt-2">
              <button
                onClick={handleDeleteForMe}
                className="w-full py-2 bg-cream-200 hover:bg-cream-250 dark:bg-ink-850 dark:hover:bg-ink-800 text-neutral-500 dark:text-cream-200 text-2xs ledger-secondary"
              >
                Apagar para mim (Local)
              </button>
              
              {messageToDelete.senderId === user?.id && (
                <button
                  onClick={handleDeleteForEveryone}
                  className="w-full py-2 bg-rose-600 hover:bg-rose-700 text-white text-2xs ledger-secondary"
                >
                  Apagar para todos
                </button>
              )}

              <button
                onClick={() => {
                  setShowDeleteModal(false);
                  setMessageToDelete(null);
                }}
                className="w-full py-1.5 text-muted-strong hover:text-neutral-500 dark:hover:text-cream-200 bg-transparent border-0 text-2xs font-mono uppercase cursor-pointer mt-1"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* New conversation lists and bulk sender overlay modals */}
      {showNewModal && (
        <NewConversationModal
          contacts={allowedContacts}
          role={role}
          onClose={() => setShowNewModal(false)}
          onSelect={handleStartConversation}
        />
      )}

      {showBulkModal && (
        <BulkSendModal
          contacts={allowedContacts}
          onClose={() => setShowBulkModal(false)}
          onSendBulk={handleSendBulk}
        />
      )}
    </div>
  );
}
