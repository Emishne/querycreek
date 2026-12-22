import { apiClient } from '../client';

/**
 * Notifications API wrapper for frontend
 */
export const notificationApi = {
  /**
   * Get user's notifications
   * @param {boolean} unreadOnly - Only fetch unread notifications
   * @returns {Promise<Array>}
   */
  async list(unreadOnly = false) {
    const params = unreadOnly ? '?unreadOnly=true' : '';
    const response = await apiClient.get(`/notifications${params}`);
    return response.data || [];
  },

  /**
   * Mark a notification as read
   * @param {string} id - Notification ID
   * @returns {Promise<Object>}
   */
  async markAsRead(id) {
    return apiClient.patch(`/notifications/${id}`, { is_read: true });
  },

  /**
   * Delete a notification
   * @param {string} id - Notification ID
   * @returns {Promise<Object>}
   */
  async delete(id) {
    return apiClient.delete(`/notifications/${id}`);
  },

  /**
   * Mark all notifications as read
   * @returns {Promise<Object>}
   */
  async markAllAsRead() {
    const notifications = await this.list(true);
    await Promise.all(
      notifications.map(notification => this.markAsRead(notification.id))
    );
    return { message: 'All notifications marked as read' };
  }
};
