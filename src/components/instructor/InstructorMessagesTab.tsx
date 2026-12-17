import React, { useState, useEffect } from 'react';
import MessagesWorkspace from '../messaging/MessagesWorkspace';
import { messageService, SupabaseAnnouncement } from '../../services/supabase/messageService';
import { useAuth } from '../auth/AuthProvider';
import { useToast } from '../ui/Toast';
import { Volume2, Megaphone, Loader2, MessageSquare } from 'lucide-react';

interface InstructorMessagesTabProps {
  students?: any[];
  courses?: any[];
  setCurrentPage?: (page: any) => void;
}

export default function InstructorMessagesTab({ setCurrentPage }: InstructorMessagesTabProps) {
  const { user } = useAuth();
  const toast = useToast();
  const [selectedChatType, setSelectedChatType] = useState<'individual' | 'mural'>('individual');
  const [muralAnnouncementText, setMuralAnnouncementText] = useState('');
  const [muralFeed, setMuralFeed] = useState<SupabaseAnnouncement[]>([]);
  const [loadingMural, setLoadingMural] = useState(false);

  const loadMuralAnnouncements = async () => {
    setLoadingMural(true);
    try {
      const ads = await messageService.getAnnouncements('PROFESSOR');
      setMuralFeed(ads);
    } catch (err) {
      console.error('Error fetching mural:', err);
    } finally {
      setLoadingMural(false);
    }
  };

  useEffect(() => {
    if (selectedChatType === 'mural') {
      loadMuralAnnouncements();
    }
  }, [selectedChatType]);

  const handlePublishAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!muralAnnouncementText.trim() || !user?.id) return;

    try {
      await messageService.createAnnouncement({
        author_id: user.id,
        titulo: 'Aviso do Professor',
        mensagem: muralAnnouncementText.trim(),
        destinatarios: 'ALUNO' // Target students
      });

      toast.success('Aviso publicado no mural.');
      setMuralAnnouncementText('');
      loadMuralAnnouncements();
    } catch (err: any) {
      toast.error(`Erro ao publicar no mural: ${err.message || err}`);
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 text-left">
      {/* Só a escolha entre conversa e mural: o título da página já está no topo. */}
      <div role="tablist" aria-label="Tipo de comunicação" className="flex shrink-0 flex-wrap gap-2">
        <button
          type="button"
          role="tab"
          aria-selected={selectedChatType === 'individual'}
          onClick={() => setSelectedChatType('individual')}
          className={`min-h-10 rounded-full border px-3.5 text-sm font-medium transition-colors ${
            selectedChatType === 'individual'
              ? 'border-ink-900 bg-ink-900 text-white dark:border-gold-400 dark:bg-gold-400 dark:text-ink-900'
              : 'border-cream-250 bg-white text-muted-strong hover:border-accent/50 dark:border-ink-750 dark:bg-ink-900'
          }`}
        >
          Conversas privadas
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={selectedChatType === 'mural'}
          onClick={() => setSelectedChatType('mural')}
          className={`min-h-10 rounded-full border px-3.5 text-sm font-medium transition-colors ${
            selectedChatType === 'mural'
              ? 'border-ink-900 bg-ink-900 text-white dark:border-gold-400 dark:bg-gold-400 dark:text-ink-900'
              : 'border-cream-250 bg-white text-muted-strong hover:border-accent/50 dark:border-ink-750 dark:bg-ink-900'
          }`}
        >
          Mural de avisos
        </button>
      </div>

      <div className="min-h-0 flex-1">
      {selectedChatType === 'individual' ? (
        <MessagesWorkspace role="PROFESSOR" />
      ) : (
        <div className="grid h-full grid-cols-1 items-start gap-6 overflow-y-auto lg:grid-cols-12">
          {/* Announcement formulation row */}
          <div className="lg:col-span-5 bg-cream-100 dark:bg-ink-900 p-6 rounded-3xl border border-gray-150 dark:border-ink-800/60 text-left space-y-4 shadow-xs">
            <div>
              <h4 className="font-serif font-semibold text-ink-900 dark:text-cream-100 text-sm m-0">Afixar Aviso de Aula no Mural</h4>
              <p className="text-2xs text-muted-strong dark:text-cream-200/75 font-mono mt-0.5 uppercase">PAINEL DE BOLETINS CURRICULARES</p>
            </div>

            <form onSubmit={handlePublishAnnouncement} className="space-y-4">
              <textarea aria-label="Texto do aviso do mural"
                rows={4}
                required
                placeholder="Redija o informe para os formandos..."
                value={muralAnnouncementText}
                onChange={(e) => setMuralAnnouncementText(e.target.value)}
                className="w-full p-3 text-xs bg-cream-200 dark:bg-ink-800 border border-gray-200 dark:border-ink-750 rounded-xl text-body dark:text-cream-100 focus:border-gold-600"
              />

              <button
                type="submit"
                className="w-full py-2.5 bg-gold-600 hover:bg-gold-600 text-ink-900 border-0 rounded-xl text-2xs font-mono font-bold uppercase tracking-widest cursor-pointer shadow-sm transition-all"
              >
                Publicar Comunicação no Mural
              </button>
            </form>
          </div>

          {/* Existing lists */}
          <div className="lg:col-span-7 bg-cream-100 dark:bg-ink-900 p-6 rounded-3xl border border-gray-150 dark:border-ink-800/60 space-y-4 text-left shadow-xs">
            <span className="text-xs font-mono text-muted-strong dark:text-cream-200/75 uppercase tracking-widest block font-black border-b border-gray-150 dark:border-ink-800/60 pb-2">
              Atividade Registada no Mural de Avisos
            </span>
            
            {loadingMural ? (
              <div className="flex justify-center items-center py-10">
                <Loader2 className="w-6 h-6 animate-spin text-gold-600" />
              </div>
            ) : muralFeed.length === 0 ? (
              <p className="text-center font-mono text-muted-strong dark:text-cream-200/40 text-xs py-10">
                Nenhum aviso registado no mural de avisos.
              </p>
            ) : (
              <div className="space-y-3 max-h-96 overflow-y-auto w-full pr-1">
                {muralFeed.map((feedItem) => (
                  <div key={feedItem.id} className="p-4 bg-cream-200/50 dark:bg-ink-800/40 border border-gray-150 dark:border-ink-800/60 rounded-2xl text-left space-y-1.5 hover:border-warning/30 dark:hover:border-gold-600/30 transition-all">
                    <div className="flex justify-between items-center text-2xs font-mono font-bold text-gold-600">
                      <span className="uppercase">INFORMATIVO GERAL</span>
                      <span className="text-muted-strong dark:text-cream-200/40 font-semibold">
                        {new Date(feedItem.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-xs text-body dark:text-cream-100 font-sans leading-relaxed m-0">{feedItem.mensagem}</p>
                    <span className="block text-2xs font-mono text-muted-strong dark:text-cream-200/40 font-semibold">
                      ID do Autor: {feedItem.author_id}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
