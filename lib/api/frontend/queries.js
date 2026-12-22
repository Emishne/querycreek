import { apiClient } from '../client';

/**
 * Query letters API wrapper for frontend
 * Provides methods for query letter operations
 */
export const queryApi = {
  /**
   * List query letters with optional filters
   * @param {Object} filters - Filter options
   * @returns {Promise<Object>}
   */
  async list(filters = {}) {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== null && value !== undefined && value !== '') {
        params.append(key, value);
      }
    });
    const queryString = params.toString();
    return apiClient.get(`/queries${queryString ? `?${queryString}` : ''}`);
  },

  /**
   * Get a query letter by ID
   * @param {string} id - Query ID
   * @returns {Promise<Object>}
   */
  async getById(id) {
    return apiClient.get(`/queries/${id}`);
  },

  /**
   * Create a new query letter
   * @param {Object} queryData - Query letter data
   * @returns {Promise<Object>}
   */
  async create(queryData) {
    return apiClient.post('/queries', queryData);
  },

  /**
   * Update a query letter
   * @param {string} id - Query ID
   * @param {Object} updates - Fields to update
   * @returns {Promise<Object>}
   */
  async update(id, updates) {
    return apiClient.patch(`/queries/${id}`, updates);
  },

  /**
   * Delete a query letter
   * @param {string} id - Query ID
   * @returns {Promise<Object>}
   */
  async delete(id) {
    return apiClient.delete(`/queries/${id}`);
  },

  /**
   * Get comments for a query
   * @param {string} id - Query ID
   * @returns {Promise<Array>}
   */
  async getComments(id) {
    return apiClient.get(`/queries/${id}/comments`);
  },

  /**
   * Add a comment to a query
   * @param {string} id - Query ID
   * @param {string} comment - Comment text
   * @returns {Promise<Object>}
   */
  async addComment(id, comment) {
    return apiClient.post(`/queries/${id}/comments`, { comment });
  },

  /**
   * Toggle like on a query
   * @param {string} id - Query ID
   * @returns {Promise<Object>}
   */
  async toggleLike(id) {
    return apiClient.post(`/queries/${id}/like`);
  },

  /**
   * Get like status and count for a query
   * @param {string} id - Query ID
   * @returns {Promise<Object>} - Returns { likeCount, isLiked }
   */
  async getLikeStatus(id) {
    return apiClient.get(`/queries/${id}/like`);
  },

  /**
   * Toggle like on a comment
   * @param {string} queryId - Query ID
   * @param {string} commentId - Comment ID
   * @returns {Promise<Object>}
   */
  async toggleCommentLike(queryId, commentId) {
    return apiClient.post(`/queries/${queryId}/comments/${commentId}/like`);
  },

  /**
   * Get comment like status
   * @param {string} queryId - Query ID
   * @param {string} commentId - Comment ID
   * @returns {Promise<Object>}
   */
  async getCommentLikeStatus(queryId, commentId) {
    return apiClient.get(`/queries/${queryId}/comments/${commentId}/like`);
  }
};
