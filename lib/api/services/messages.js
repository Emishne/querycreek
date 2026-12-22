import { BaseService } from './base';
import { userService } from './users';

/**
 * Message service handling user messaging operations
 */
export class MessageService extends BaseService {
  /**
   * Get usernames for multiple user IDs using secure batch RPC function
   * @param {Object} supabase - Supabase client
   * @param {Array<string>} userIds - Array of user IDs
   * @returns {Promise<Map<string, string>>} Map of userId to username
   */
  async getUsernamesByIds(supabase, userIds) {
    const usernameMap = new Map();
    
    if (!userIds || userIds.length === 0) {
      return usernameMap;
    }

    try {
      const { data, error } = await supabase.rpc('get_usernames_by_ids', {
        user_ids: userIds
      });
      
      if (error) {
        this.logger.warn('Failed to get usernames in batch:', { error: error.message });
        return usernameMap;
      }
      
      // Build map from results
      if (data && Array.isArray(data)) {
        data.forEach(row => {
          if (row.user_id && row.username) {
            usernameMap.set(row.user_id, row.username);
          }
        });
      }
      
      return usernameMap;
    } catch (error) {
      this.logger.warn('Error getting usernames in batch:', { error: error.message });
      return usernameMap;
    }
  }

  /**
   * Enrich messages with usernames
   * Uses batch lookup for efficiency when dealing with multiple messages.
   * Falls back to JOIN data if available (when RLS permits), otherwise uses
   * the username map from batch RPC lookup.
   * 
   * @param {Object} supabase - Supabase client
   * @param {Array} messages - Messages to enrich
   * @param {string} currentUserId - Current user ID
   * @returns {Promise<Array>}
   */
  async enrichMessagesWithUsernames(supabase, messages, currentUserId) {
    // Collect unique user IDs that need username lookup
    // Skip current user since we know their username from auth context
    const userIds = new Set();
    messages.forEach(msg => {
      if (msg.sender_id && msg.sender_id !== currentUserId) {
        userIds.add(msg.sender_id);
      }
      if (msg.recipient_id && msg.recipient_id !== currentUserId) {
        userIds.add(msg.recipient_id);
      }
    });

    // Fetch usernames for all unique IDs in a single batch call
    const usernameMap = await this.getUsernamesByIds(supabase, Array.from(userIds));

    // Enrich messages with usernames
    // Priority: 1) JOIN data from Supabase query (msg.sender?.username)
    //           2) Username from batch RPC lookup (usernameMap)
    //           3) null if neither available
    return messages.map(msg => ({
      ...msg,
      sender_username: msg.sender?.username || usernameMap.get(msg.sender_id) || null,
      recipient_username: msg.recipient?.username || usernameMap.get(msg.recipient_id) || null
    }));
  }

  /**
   * Send a message to another user
   * @param {string} senderId - Sender user ID
   * @param {string} recipientUsername - Recipient username
   * @param {string} subject - Message subject
   * @param {string} body - Message body
   * @returns {Promise<Object>}
   */
  async send(senderId, recipientUsername, subject, body) {
    const supabase = await this.getSupabaseClient();
    
    try {
      this.validateRequired({ subject, body }, ['subject', 'body']);

      // Get recipient ID using secure RPC function (bypasses RLS)
      const recipient = await userService.getByUsername(recipientUsername);

      if (!recipient) {
        throw new Error('Recipient not found');
      }

      // Prevent users from sending messages to themselves
      if (recipient.id === senderId) {
        throw new Error('You cannot send messages to yourself');
      }

      const { data, error } = await supabase
        .from('messages')
        .insert([{
          sender_id: senderId,
          recipient_id: recipient.id,
          subject: this.sanitizeString(subject),
          message_text: this.sanitizeString(body),
          is_read: false,
          created_at: new Date().toISOString()
        }])
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      this.handleError(error, 'MessageService.send');
    }
  }

  /**
   * Get inbox messages for a user
   * @param {string} userId - User ID
   * @param {number} limit - Maximum messages to return
   * @returns {Promise<Array>}
   */
  async getInbox(userId, limit = 50) {
    const supabase = await this.getSupabaseClient();
    
    try {
      const { data, error } = await supabase
        .from('messages')
        .select(`
          *,
          sender:users!messages_sender_id_fkey(username),
          recipient:users!messages_recipient_id_fkey(username)
        `)
        .eq('recipient_id', userId)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) throw error;
      
      // Enrich messages with usernames (handles RLS-blocked joins)
      return await this.enrichMessagesWithUsernames(supabase, data || [], userId);
    } catch (error) {
      this.handleError(error, 'MessageService.getInbox');
    }
  }

  /**
   * Get sent messages for a user
   * @param {string} userId - User ID
   * @param {number} limit - Maximum messages to return
   * @returns {Promise<Array>}
   */
  async getSent(userId, limit = 50) {
    const supabase = await this.getSupabaseClient();
    
    try {
      const { data, error } = await supabase
        .from('messages')
        .select(`
          *,
          sender:users!messages_sender_id_fkey(username),
          recipient:users!messages_recipient_id_fkey(username)
        `)
        .eq('sender_id', userId)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) throw error;
      
      // Enrich messages with usernames (handles RLS-blocked joins)
      return await this.enrichMessagesWithUsernames(supabase, data || [], userId);
    } catch (error) {
      this.handleError(error, 'MessageService.getSent');
    }
  }

  /**
   * Get a single message by ID
   * @param {string} messageId - Message ID
   * @param {string} userId - User ID requesting the message
   * @returns {Promise<Object|null>}
   */
  async getById(messageId, userId) {
    const supabase = await this.getSupabaseClient();
    
    try {
      const { data, error } = await supabase
        .from('messages')
        .select(`
          *,
          sender:users!messages_sender_id_fkey(username),
          recipient:users!messages_recipient_id_fkey(username)
        `)
        .eq('id', messageId)
        .single();

      if (error) throw error;

      // Verify user is sender or recipient
      if (data.sender_id !== userId && data.recipient_id !== userId) {
        throw new Error('Unauthorized');
      }

      // Enrich message with usernames (handles RLS-blocked joins)
      const enriched = await this.enrichMessagesWithUsernames(supabase, [data], userId);
      return enriched[0];
    } catch (error) {
      this.handleError(error, 'MessageService.getById');
    }
  }

  /**
   * Mark a message as read
   * @param {string} messageId - Message ID
   * @param {string} userId - User ID marking as read
   * @returns {Promise<void>}
   */
  async markAsRead(messageId, userId) {
    const supabase = await this.getSupabaseClient();
    
    try {
      // Verify user is recipient
      const { data: message } = await supabase
        .from('messages')
        .select('recipient_id')
        .eq('id', messageId)
        .single();

      if (!message || message.recipient_id !== userId) {
        throw new Error('Unauthorized');
      }

      const { error } = await supabase
        .from('messages')
        .update({ is_read: true })
        .eq('id', messageId);

      if (error) throw error;
    } catch (error) {
      this.handleError(error, 'MessageService.markAsRead');
    }
  }

  /**
   * Get unread message count for a user
   * @param {string} userId - User ID
   * @returns {Promise<number>}
   */
  async getUnreadCount(userId) {
    const supabase = await this.getSupabaseClient();
    
    try {
      const { data, error } = await supabase
        .from('messages')
        .select('id')
        .eq('recipient_id', userId)
        .eq('is_read', false);

      if (error) throw error;
      return data?.length || 0;
    } catch (error) {
      this.logger.warn('MessageService.getUnreadCount error:', error);
      return 0;
    }
  }

  /**
   * Delete a message
   * @param {string} messageId - Message ID
   * @param {string} userId - User ID requesting deletion
   * @returns {Promise<void>}
   */
  async delete(messageId, userId) {
    const supabase = await this.getSupabaseClient();
    
    try {
      // Verify user is sender or recipient
      const { data: message } = await supabase
        .from('messages')
        .select('sender_id, recipient_id')
        .eq('id', messageId)
        .single();

      if (!message || (message.sender_id !== userId && message.recipient_id !== userId)) {
        throw new Error('Unauthorized');
      }

      const { error } = await supabase
        .from('messages')
        .delete()
        .eq('id', messageId);

      if (error) throw error;
    } catch (error) {
      this.handleError(error, 'MessageService.delete');
    }
  }

  /**
   * Mark thread messages as read
   * @param {string} userId - Current user ID
   * @param {string} otherUserId - Other user ID
   * @returns {Promise<void>}
   */
  async markThreadAsRead(userId, otherUserId) {
    const supabase = await this.getSupabaseClient();
    
    try {
      const { error } = await supabase
        .from('messages')
        .update({ is_read: true })
        .eq('recipient_id', userId)
        .eq('sender_id', otherUserId)
        .eq('is_read', false);

      if (error) throw error;
    } catch (error) {
      this.handleError(error, 'MessageService.markThreadAsRead');
    }
  }
}

export const messageService = new MessageService();
