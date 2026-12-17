import { supabase } from '../../lib/supabase/client';
import type { UserRole } from '../../types';
import type { CourseStaff, DirectoryPerson, Enrollment } from '../../lib/messaging/audience';
import { messagingAudience } from '../../lib/messaging/audience';

/** Uma linha de `users` tal como a lista de contactos a devolve. */
export interface AllowedContact {
  id: string;
  email: string;
  nome_completo: string;
  role: UserRole;
  foto_perfil: string | null;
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

  // 11. Fetch announcements
  async getAnnouncements(role: 'ALL' | 'ALUNO' | 'PROFESSOR' = 'ALL'): Promise<SupabaseAnnouncement[]> {
    const { data, error } = await supabase
      .from('announcements')
      .select('*')
      .or(`destinatarios.eq.ALL,destinatarios.eq.${role}`)
      .order('created_at', { ascending: false });
    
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

    // Step B: Retrieve partner profiles and their latest chat message in parallel
    const [usersResult, ...lastMsgResults] = await Promise.all([
      supabase
        .from('users')
        .select('id, email, nome_completo, role, foto_perfil')
        .in('id', partnerIds),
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

    return (usersResult.data || []).map((u: any, index: number) => {
      const entry = partnerMap.get(u.id);
      const lastMsgData = lastMsgResults[index];
      const lastMessage = lastMsgData?.data?.[0] || null;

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
   * A regra está em `lib/messaging/permissions.ts` — uma função pura, testada.
   * Aqui só se carrega o que ela precisa: pessoas, matrículas e quem lecciona o
   * quê. Antes a regra era um `eq('role', 'PROFESSOR')` escondido numa consulta:
   * o aluno não via colegas de turma nem a administração, e ninguém conseguia
   * testar a decisão.
   */
  async getAllowedContacts(userId: string, role: UserRole): Promise<AllowedContact[]> {
    validateUUID(userId);

    const [peopleResult, enrollmentsResult, coursesResult] = await Promise.all([
      supabase.from('users').select('id, email, nome_completo, role, foto_perfil').neq('id', userId),
      supabase.from('enrollments').select('student_id, course_id'),
      supabase.from('courses').select('id, teacher_id'),
    ]);

    if (peopleResult.error) {
      console.error('Error fetching allowed contacts:', peopleResult.error);
      throw peopleResult.error;
    }

    const people: DirectoryPerson[] = (peopleResult.data ?? []).map((row: any) => ({
      id: row.id,
      role: row.role,
      name: row.nome_completo ?? undefined,
    }));

    const enrollments: Enrollment[] = (enrollmentsResult.data ?? []).map((row: any) => ({
      studentId: row.student_id,
      courseId: row.course_id,
    }));

    const courses: CourseStaff[] = (coursesResult.data ?? []).map((row: any) => ({
      courseId: row.id,
      teacherId: row.teacher_id ?? null,
    }));

    const audience = messagingAudience({
      me: { id: userId, role },
      people,
      enrollments,
      courses,
    });

    const allowedIds = new Set(audience.filter((entry) => entry.allowed).map((entry) => entry.person.id));
    return (peopleResult.data ?? []).filter((row: any) => allowedIds.has(row.id));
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
