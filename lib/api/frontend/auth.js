import { apiClient } from '../client';

/**
 * Authentication API wrapper for frontend
 * Provides methods for user authentication operations
 */
export const authApi = {
  /**
   * Sign up a new user
   * @param {string} email - User email
   * @param {string} password - User password
   * @param {string} username - Username
   * @returns {Promise<Object>}
   */
  async signUp(email, password, username) {
    return apiClient.post('/auth/signup', { email, password, username });
  },

  /**
   * Sign in an existing user
   * @param {string} email - User email
   * @param {string} password - User password
   * @returns {Promise<Object>}
   */
  async signIn(email, password) {
    return apiClient.post('/auth/login', { email, password });
  },

  /**
   * Sign out the current user
   * @returns {Promise<Object>}
   */
  async signOut() {
    return apiClient.post('/auth/logout');
  },

  /**
   * Request password reset email
   * @param {string} email - User email
   * @returns {Promise<Object>}
   */
  async resetPassword(email) {
    return apiClient.post('/auth/reset-password', { email });
  },

  /**
   * Update user password
   * @param {string} newPassword - New password
   * @returns {Promise<Object>}
   */
  async updatePassword(newPassword) {
    return apiClient.post('/auth/update-password', { newPassword });
  }
};
