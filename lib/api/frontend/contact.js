import { apiClient } from '../client';

/**
 * Contact messages API wrapper for frontend
 */
export const contactApi = {
  /**
   * Get all contact messages (admin only)
   * @returns {Promise<Array>}
   */
  async list() {
    const response = await apiClient.get('/contact/messages');
    return response.data || [];
  },

  /**
   * Send a contact message
   * @param {Object} messageData - Message data
   * @param {string} messageData.email - Sender email
   * @param {string} messageData.subject - Message subject
   * @param {string} messageData.message - Message content
   * @returns {Promise<Object>}
   */
  async send(messageData) {
    return apiClient.post('/contact', messageData);
  },

  /**
   * Mark a contact message as read
   * @param {string} id - Message ID
   * @returns {Promise<Object>}
   */
  async markAsRead(id) {
    return apiClient.patch(`/contact/messages/${id}`, { is_read: true });
  },

  /**
   * Delete a contact message
   * @param {string} id - Message ID
   * @returns {Promise<Object>}
   */
  async delete(id) {
    return apiClient.delete(`/contact/messages/${id}`);
  }
};
