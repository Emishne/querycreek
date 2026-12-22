import { apiClient } from '../client';

/**
 * Users API wrapper for frontend
 * Provides methods for user profile operations
 */
export const userApi = {
  /**
   * Get current user profile
   * @returns {Promise<Object>}
   */
  async getProfile() {
    return apiClient.get('/users/me');
  },

  /**
   * Update current user profile
   * @param {Object} updates - Profile updates
   * @returns {Promise<Object>}
   */
  async updateProfile(updates) {
    return apiClient.patch('/users/me', updates);
  },

  /**
   * Create user profile (used during signup/oauth callback)
   * @param {Object} profileData - Profile data
   * @param {string} profileData.username - Username
   * @returns {Promise<Object>}
   */
  async createProfile(profileData) {
    return apiClient.post('/users/me', profileData);
  }
};
