import { apiClient } from '../client';

/**
 * Agents API wrapper for frontend
 * Provides methods for agent-related operations
 */
export const agentApi = {
  /**
   * List all agents
   * @param {Object} options - Query options
   * @returns {Promise<Array>}
   */
  async list(options = {}) {
    const params = new URLSearchParams();
    Object.entries(options).forEach(([key, value]) => {
      if (value !== null && value !== undefined) {
        params.append(key, value.toString());
      }
    });
    const queryString = params.toString();
    return apiClient.get(`/agents${queryString ? `?${queryString}` : ''}`);
  },

  /**
   * Search for agents
   * @param {string} searchTerm - Search term
   * @param {number} limit - Maximum results
   * @returns {Promise<Array>}
   */
  async search(searchTerm, limit = 10) {
    const params = new URLSearchParams({
      search: searchTerm,
      limit: limit.toString()
    });
    return apiClient.get(`/agents?${params.toString()}`);
  },

  /**
   * Get queries for a specific agent (alias: getByName)
   * @param {string} name - Agent name
   * @returns {Promise<Object>}
   */
  async getByName(name) {
    return apiClient.get(`/agents/${encodeURIComponent(name)}`);
  },

  /**
   * Get agent profile (alias for getByName)
   * @param {string} name - Agent name
   * @returns {Promise<Object>}
   */
  async getProfile(name) {
    return this.getByName(name);
  },

  /**
   * Follow an agent
   * @param {string} name - Agent name
   * @returns {Promise<Object>}
   */
  async follow(name) {
    return apiClient.post(`/agents/${encodeURIComponent(name)}/follow`);
  },

  /**
   * Unfollow an agent
   * @param {string} name - Agent name
   * @returns {Promise<Object>}
   */
  async unfollow(name) {
    return apiClient.delete(`/agents/${encodeURIComponent(name)}/follow`);
  },

  /**
   * Toggle follow status for an agent
   * @param {string} name - Agent name
   * @param {string} followType - Follow type (default: 'track')
   * @returns {Promise<Object>}
   */
  async toggleFollow(name, followType = 'track') {
    const response = await apiClient.post(`/agents/${encodeURIComponent(name)}/follow`, { followType });
    // API returns { following: boolean } directly
    return response || {};
  },

  /**
   * Get follow status for an agent
   * @param {string} name - Agent name
   * @returns {Promise<Object>}
   */
  async getFollowStatus(name) {
    return apiClient.get(`/agents/${encodeURIComponent(name)}/follow`);
  },

  /**
   * Get count of followed agents for current user
   * @returns {Promise<number>}
   */
  async getFollowedCount() {
    const response = await apiClient.get('/agents/followed/count');
    // API returns { count: number } directly
    return response?.count || response?.data?.count || 0;
  },

  /**
   * Get watchlist for current user (followed agents with notification status)
   * @param {number|null} limit - Optional limit on number of results
   * @param {number|null} offset - Optional offset for pagination
   * @returns {Promise<Array>}
   */
  async getWatchlist(limit = null, offset = null) {
    const params = new URLSearchParams();
    if (limit !== null && limit !== undefined) {
      params.append('limit', limit.toString());
    }
    if (offset !== null && offset !== undefined) {
      params.append('offset', offset.toString());
    }
    const queryString = params.toString();
    return apiClient.get(`/agents/watchlist${queryString ? `?${queryString}` : ''}`);
  }
};
