import { supabase } from '../../lib/supabase/client';
import { activityTracker } from '../../lib/activity/tracker';
import type { UserRole } from '../../types';

/** Uma linha de `users` tal como a lista de contactos a devolve. */
export interface AllowedContact {
  id: string;
  email: string;
  nome_completo: string;
  role: UserRole;
  foto_perfil: string | null;
  /** Turmas e cursos em comum — o ecrã usa isto para explicar a lista. */
  turmas: string[];
}

export interface SupabaseMessage {
  id: string;
  sender_id: string;
  receiver_id: string;
  texto: string;
  lido: boolean;
  created_at: string;
  edited_at?: string;
  deleted_at?: string;
  reply_to_message_id?: string;
  status?: string; // 'SENDING' | 'SENT' | 'DELIVERED' | 'READ' | 'FAILED'
  forwarded_from?: string;
  voice_data?: any;
}

export interface SupabaseAnnouncement {
  id: string;
  author_id: string;
  titulo: string;
  mensagem: string;
  destinatarios: 'ALL' | 'ALUNO' | 'PROFESSOR';
  created_at: string;
}

export interface SendMessagePayload {
  senderId: string;
  receiverId: string;
  texto: string;
  replyToMessageId?: string;
  attachments?: File[];
  forwardedFrom?: string;
  voiceData?: any;
}

const validateUUID = (id: string): void => {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!uuidRegex.test(id)) {
    throw new Error(`ID inválido: ${id}. Apenas UUIDs são aceites.`);
  }
};

export const messageService = {
  // 1. Get all messages (fallback / global fetch)
  async getMessages(userId: string): Promise<SupabaseMessage[]> {
    validateUUID(userId);
    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .or(`sender_id.eq.${userId},receiver_id.eq.${userId}`)
      .order('created_at', { ascending: false });
    
    if (error) {
      console.error(`Error fetching messages for user ${userId}:`, error);
      throw error;
    }
    return (data || []) as SupabaseMessage[];
  },

  // 2. Get messages paginated (cursor-based for high-performance)
  async getMessagesPaginated(
    userId: string, 
    partnerId: string, 
    cursor?: string, 
    limit: number = 50
  ): Promise<{ messages: SupabaseMessage[]; nextCursor: string | null }> {
    validateUUID(userId);
    validateUUID(partnerId);
    try {
      let query = supabase
        .from('messages')
        .select('*, chat_media(*)')
        .or(`and(sender_id.eq.${userId},receiver_id.eq.${partnerId}),and(sender_id.eq.${partnerId},receiver_id.eq.${userId})`)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (cursor) {
        query = query.lt('created_at', cursor);
      }

      const { data, error } = await query;
      if (error) throw error;

      const messages = (data || []).reverse(); // order chronologically for the client
      const nextCursor = data && data.length === limit 
        ? data[data.length - 1].created_at 
        : null;

      return { messages, nextCursor };
    } catch (err) {
      console.warn('getMessagesPaginated failed, falling back to client-side filter:', err);
      // Fallback: load all messages and paginate locally
      const all = await this.getMessages(userId);
      const filtered = all
        .filter(m => 
          (m.sender_id === userId && m.receiver_id === partnerId) || 
          (m.sender_id === partnerId && m.receiver_id === userId)
        )
        .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
      
      return {
        messages: filtered,
        nextCursor: null
      };
    }
  },

  // 3. Send message supporting both positional arguments (for legacy compatibility) and an options payload object
  async sendMessage(
    senderIdOrPayload: string | SendMessagePayload,
    receiverId?: string,
    texto?: string,
    replyToMessageId?: string
  ): Promise<SupabaseMessage> {
    let payloadObj: SendMessagePayload;

    if (typeof senderIdOrPayload === 'string') {
      payloadObj = {
        senderId: senderIdOrPayload,
        receiverId: receiverId || '',
        texto: texto || '',
        replyToMessageId
      };
    } else {
      payloadObj = senderIdOrPayload;
    }

    if (payloadObj.senderId) validateUUID(payloadObj.senderId);
    if (payloadObj.receiverId) validateUUID(payloadObj.receiverId);

    const insertPayload: any = {
      sender_id: payloadObj.senderId,
      receiver_id: payloadObj.receiverId,
      texto: payloadObj.texto,
      lido: false,
    };

    // Add extra optional fields with safe dynamic checking
    if (payloadObj.replyToMessageId) {
      insertPayload.reply_to_message_id = payloadObj.replyToMessageId;
    }
    if (payloadObj.forwardedFrom) {
      insertPayload.forwarded_from = payloadObj.forwardedFrom;
    }
    if (payloadObj.voiceData) {
      insertPayload.voice_data = payloadObj.voiceData;
    }

    // Attempt to set status if column is supported
    insertPayload.status = 'SENT';

    const { data, error } = await supabase
      .from('messages')
      .insert(insertPayload)
      .select()
      .single();
    
    if (error) {
      console.error('Error sending message in Supabase:', error);
      throw error;
    }

    // «Enviou uma mensagem» entra no registo — sem o texto, que não é da conta
    // de ninguém além dos dois interlocutores.
    activityTracker.track('MESSAGE_SENT', { entityType: 'message', entityId: data.id });

    // Handle optional attachments if provided
    if (payloadObj.attachments && payloadObj.attachments.length > 0) {
      try {
        await Promise.all(
          payloadObj.attachments.map(async (file) => {
            const filePath = `${payloadObj.senderId}/${data.id}/${file.name}`;
            const { error: uploadError } = await supabase.storage
              .from('chat-media')
              .upload(filePath, file, { upsert: true });

            if (uploadError) throw uploadError;

            const { data: { publicUrl } } = supabase.storage
              .from('chat-media')
              .getPublicUrl(filePath);

            await supabase.from('chat_media').insert({
              message_id: data.id,
              file_name: file.name,
              file_type: file.type.startsWith('image/') ? 'image' : file.type.startsWith('video/') ? 'video' : 'document',
              mime_type: file.type,
              file_size: file.size,
              url: publicUrl,
            });
          })
        );
      } catch (attachErr) {
        console.warn('Failed to upload attachments (table or storage bucket might not exist):', attachErr);
      }
    }

    return data as SupabaseMessage;
  },

  // 4. Edit message
  async editMessage(messageId: string, novoTexto: string): Promise<boolean> {
    const { error } = await supabase
      .from('messages')
      .update({ 
        texto: novoTexto, 
        edited_at: new Date().toISOString() 
      })
      .eq('id', messageId);
    
    if (error) {
      console.error('Error editing message:', error);
      throw error;
    }
    return true;
  },

  // 5. Delete message for everyone (Soft Delete: wipes text content for compliance/privacy)
  async deleteMessageForEveryone(messageId: string): Promise<boolean> {
    const { error } = await supabase
      .from('messages')
      .update({ 
        deleted_at: new Date().toISOString(),
        texto: 'Mensagem eliminada' // Nulified or substituted for compliance
      })
      .eq('id', messageId);
    
    if (error) {
      console.error('Error deleting message for everyone:', error);
      throw error;
    }
    return true;
  },

  // 6. Delete message for me
  async deleteMessageForMe(userId: string, messageId: string, _partnerId: string): Promise<boolean> {
    validateUUID(userId);
    const { error } = await supabase
      .from('message_deletions')
      .upsert({ user_id: userId, message_id: messageId }, { onConflict: 'user_id,message_id' });
    
    if (error) {
      console.error('Erro ao eliminar mensagem para mim (tabela message_deletions):', error);
      throw error;
    }
    return true;
  },

  // 7. Clear conversation
  async clearConversation(userId: string, partnerId: string): Promise<boolean> {
    validateUUID(userId);
    validateUUID(partnerId);
    const clearedAt = new Date().toISOString();
    
    const { error } = await supabase
      .from('conversation_clears')
      .upsert({
        user_id: userId,
        partner_id: partnerId,
        cleared_at: clearedAt
      }, { onConflict: 'user_id,partner_id' });
    
    if (error) {
      console.error('Erro ao limpar conversa no servidor:', error);
      throw error;
    }
    return true;
  },

  // 8. Get conversation clear timestamp
  async getConversationClearTimestamp(userId: string, partnerId: string): Promise<string | null> {
    validateUUID(userId);
    validateUUID(partnerId);
    const { data, error } = await supabase
      .from('conversation_clears')
      .select('cleared_at')
      .eq('user_id', userId)
      .eq('partner_id', partnerId)
      .maybeSingle();
    
    if (error) {
      console.error('Erro ao buscar timestamp de limpeza:', error);
      return null;
    }
    return data?.cleared_at || null;
  },

  // 9. Mark a single message as read
  async markAsRead(messageId: string): Promise<boolean> {
    const { error } = await supabase
      .from('messages')
      .update({ lido: true, status: 'READ' })
      .eq('id', messageId);
    
    if (error) {
      // Retry with only lido if status is unprovisioned
      const { error: retryError } = await supabase
        .from('messages')
        .update({ lido: true })
        .eq('id', messageId);
      
      if (retryError) {
        console.error(`Error marking message ${messageId} as read:`, retryError);
        throw retryError;
      }
    }
    return true;
  },

  // 10. Mark all messages in a conversation as read
  async markConversationAsRead(userId: string, partnerId: string): Promise<boolean> {
    validateUUID(userId);
    validateUUID(partnerId);
    try {
      const { error } = await supabase
        .from('messages')
        .update({ lido: true, status: 'READ' })
        .eq('receiver_id', userId)
        .eq('sender_id', partnerId)
        .eq('lido', false);
      
      if (error) {
        const { error: retryError } = await supabase
          .from('messages')
          .update({ lido: true })
          .eq('receiver_id', userId)
          .eq('sender_id', partnerId)
          .eq('lido', false);
        if (retryError) throw retryError;
      }
      return true;
    } catch (err) {
      console.error('Error marking conversation as read:', err);
      return false;
    }
  },

  /**
   * Comunicados.
   *
   * `'ALL'` significa «todos os comunicados» (é o que a administração lê), não
   * «os destinatários são todos». Antes filtrava por `destinatarios = ALL`, e um
   * comunicado dirigido só aos alunos não aparecia nem a quem o escreveu.
   */
  async getAnnouncements(role: 'ALL' | 'ALUNO' | 'PROFESSOR' = 'ALL'): Promise<SupabaseAnnouncement[]> {
    let query = supabase.from('announcements').select('*');

    if (role !== 'ALL') {
      query = query.or(`destinatarios.eq.ALL,destinatarios.eq.${role}`);
    }

    const { data, error } = await query.order('created_at', { ascending: false });

    if (error) {
      console.error(`Error fetching announcements for role ${role}:`, error);
      throw error;
    }
    return (data || []) as SupabaseAnnouncement[];
  },

  // 12. Create announcement
  async createAnnouncement(announcement: Partial<SupabaseAnnouncement>): Promise<SupabaseAnnouncement> {
    const { data, error } = await supabase
      .from('announcements')
      .insert(announcement)
      .select()
      .single();
    
    if (error) {
      console.error('Error creating announcement in Supabase:', error);
      throw error;
    }
    return data as SupabaseAnnouncement;
  },

  // 13. Get conversation partners (optimized batch retrieval)
  async getConversationPartners(userId: string): Promise<any[]> {
    validateUUID(userId);

    // Step A: Fetch distinct sender/receiver partners with message status
    const [sentResult, receivedResult] = await Promise.all([
      supabase
        .from('messages')
        .select('receiver_id')
        .eq('sender_id', userId)
        .order('created_at', { ascending: false }),
      supabase
        .from('messages')
        .select('sender_id, lido')
        .eq('receiver_id', userId)
        .order('created_at', { ascending: false }),
    ]);

    if (sentResult.error) {
      console.error('Error fetching sent partners:', sentResult.error);
      throw sentResult.error;
    }
    if (receivedResult.error) {
      console.error('Error fetching received partners:', receivedResult.error);
      throw receivedResult.error;
    }

    const partnerMap = new Map<string, { unreadCount: number }>();
    
    for (const msg of receivedResult.data || []) {
      const pid = msg.sender_id;
      if (!partnerMap.has(pid)) {
        partnerMap.set(pid, { unreadCount: 0 });
      }
      if (!msg.lido) {
        partnerMap.get(pid)!.unreadCount++;
      }
    }
    
    for (const msg of sentResult.data || []) {
      if (!partnerMap.has(msg.receiver_id)) {
        partnerMap.set(msg.receiver_id, { unreadCount: 0 });
      }
    }

    if (partnerMap.size === 0) return [];

    const partnerIds = Array.from(partnerMap.keys());

    // Step B: Retrieve partner profiles and their latest chat message in parallel.
    // Os perfis vêm de `messaging_profiles()`: a RLS de `users` escondia colegas
    // de turma uns dos outros, e uma conversa com um colega ficava sem nome.
    const [usersResult, ...lastMsgResults] = await Promise.all([
      supabase.rpc('messaging_profiles', { p_ids: partnerIds }),
      ...partnerIds.map(pid =>
        supabase
          .from('messages')
          .select('*')
          .or(`and(sender_id.eq.${userId},receiver_id.eq.${pid}),and(sender_id.eq.${pid},receiver_id.eq.${userId})`)
          .order('created_at', { ascending: false })
          .limit(1)
      )
    ]);

    if (usersResult.error) {
      console.error('Error fetching partner profiles:', usersResult.error);
      throw usersResult.error;
    }

    // A ordem das respostas não é a ordem dos ids: o map garante que a última
    // mensagem certa vai para a pessoa certa. Antes ia por índice, e um perfil
    // filtrado (ou devolvido noutra ordem) trocava as mensagens de sítio.
    const ultimaPorParceiro = new Map<string, any>();
    partnerIds.forEach((pid, index) => {
      const resultado = lastMsgResults[index];
      if (resultado && !resultado.error) {
        ultimaPorParceiro.set(pid, resultado.data?.[0] ?? null);
      }
    });

    return (usersResult.data || []).map((u: any) => {
      const entry = partnerMap.get(u.id);
      const lastMessage = ultimaPorParceiro.get(u.id) ?? null;

      return {
        id: u.id,
        email: u.email,
        nome_completo: u.nome_completo,
        role: u.role,
        foto_perfil: u.foto_perfil,
        lastMessage,
        unreadCount: entry?.unreadCount || 0
      };
    });
  },

  /**
   * 14. Com quem é que esta pessoa pode falar.
   *
   * A regra está no servidor (`can_send_message`), e `messaging_contacts()` aplica-a
   * a esta lista. Em `lib/messaging/permissions.ts` há a mesma tabela em TypeScript,
   * para o ecrã explicar uma recusa — mas quem manda é a base. Antes a lista era
   * calculada aqui, a partir de `users` e `enrollments`: o aluno não via os colegas
   * de turma, porque a RLS não lhe mostra as matrículas dos outros.
   */
  async getAllowedContacts(userId: string): Promise<AllowedContact[]> {
    validateUUID(userId);

    // A lista vem decidida do servidor: `messaging_contacts()` aplica a mesma
    // regra que a política de INSERT de `messages`. Calculá-la aqui era
    // impossível — a RLS de `users` esconde colegas e a de `enrollments` mostra
    // só as matrículas próprias, por isso o aluno nunca via a sua turma.
    const { data, error } = await supabase.rpc('messaging_contacts');

    if (error) {
      console.error('Error fetching allowed contacts:', error);
      throw error;
    }

    return (data ?? []).map((row: any) => ({
      id: row.id,
      email: row.email,
      nome_completo: row.nome_completo,
      role: row.role as UserRole,
      foto_perfil: row.foto_perfil,
      turmas: (row.shared_groups ?? []) as string[],
    }));
  },

  // 15. Reactions Support (Graceful mockable layer)
  async addReaction(messageId: string, userId: string, emoji: string): Promise<boolean> {
    validateUUID(userId);
    const { error } = await supabase
      .from('message_reactions')
      .insert({ message_id: messageId, user_id: userId, emoji });
    if (error) {
      console.error('Erro ao adicionar reação (tabela message_reactions):', error);
      throw error;
    }
    return true;
  },

  async removeReaction(messageId: string, userId: string, emoji: string): Promise<boolean> {
    validateUUID(userId);
    const { error } = await supabase
      .from('message_reactions')
      .delete()
      .eq('message_id', messageId)
      .eq('user_id', userId)
      .eq('emoji', emoji);
    if (error) {
      console.error('Erro ao remover reação:', error);
      throw error;
    }
    return true;
  },

  // 16. Pin Support (Graceful mockable layer)
  async pinMessage(conversationKey: string, messageId: string, userId: string): Promise<boolean> {
    validateUUID(userId);
    const { error } = await supabase
      .from('pinned_messages')
      .insert({ conversation_key: conversationKey, message_id: messageId, pinned_by: userId });
    if (error) {
      console.error('Erro ao fixar mensagem (tabela pinned_messages):', error);
      throw error;
    }
    return true;
  },

  async unpinMessage(conversationKey: string, messageId: string): Promise<boolean> {
    const { error } = await supabase
      .from('pinned_messages')
      .delete()
      .eq('conversation_key', conversationKey)
      .eq('message_id', messageId);
    if (error) {
      console.error('Erro ao desafixar mensagem:', error);
      throw error;
    }
    return true;
  }
};
