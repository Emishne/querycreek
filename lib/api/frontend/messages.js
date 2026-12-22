import { apiClient } from '../client';

/**
 * Messages API wrapper for frontend
 * Provides methods for messaging operations
 */
export const messageApi = {
  /**
   * Get inbox messages
   * @param {number} limit - Maximum messages to return
   * @returns {Promise<Array>}
   */
  async getInbox(limit = 50) {
    return apiClient.get(`/messages?type=inbox&limit=${limit}`);
  },

  /**
   * Get sent messages
   * @param {number} limit - Maximum messages to return
   * @returns {Promise<Array>}
   */
  async getSent(limit = 50) {
    return apiClient.get(`/messages?type=sent&limit=${limit}`);
  },

  /**
   * Send a message
   * @param {string} recipient - Recipient username
   * @param {string} subject - Message subject
   * @param {string} body - Message body
   * @returns {Promise<Object>}
   */
  async send(recipient, subject, body) {
    return apiClient.post('/messages', { recipient, subject, body });
  },

  /**
   * Get a message by ID
   * @param {string} id - Message ID
   * @returns {Promise<Object>}
   */
  async getById(id) {
    return apiClient.get(`/messages/${id}`);
  },

  /**
   * Mark a message as read
   * @param {string} id - Message ID
   * @returns {Promise<Object>}
   */
  async markAsRead(id) {
    return apiClient.patch(`/messages/${id}`, { action: 'mark_read' });
  },

  /**
   * Mark all messages in a thread as read
   * @param {string} messageId - Any message ID in the thread (used for URL)
   * @param {string} otherUserId - The other user's ID in the conversation
   * @returns {Promise<Object>}
   */
  async markThreadAsRead(messageId, otherUserId) {
    return apiClient.patch(`/messages/${messageId}`, { action: 'mark_thread_read', otherUserId });
  },

  /**
   * Delete a message
   * @param {string} id - Message ID
   * @returns {Promise<Object>}
   */
  async delete(id) {
    return apiClient.delete(`/messages/${id}`);
  }
};
