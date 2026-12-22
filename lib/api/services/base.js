import { createClient } from '@/lib/supabase/server';
import logger from '@/lib/logger';

/**
 * Base service class providing common functionality for all services
 * Handles Supabase client creation, error handling, and validation
 */
export class BaseService {
  constructor() {
    this.logger = logger;
  }

  /**
   * Get Supabase server client instance
   * @returns {Promise<SupabaseClient>}
   */
  async getSupabaseClient() {
    return await createClient();
  }

  /**
   * Handle and log errors consistently
   * @param {Error} error - The error to handle
   * @param {string} context - Context where error occurred
   * @throws {Error} Re-throws the error after logging
   */
  handleError(error, context) {
    this.logger.error(`${context}:`, error);
    throw error;
  }

  /**
   * Validate required fields in data object
   * @param {Object} data - Data object to validate
   * @param {Array<string>} fields - Array of required field names
   * @throws {Error} If any required fields are missing
   */
  validateRequired(data, fields) {
    const missing = fields.filter(field => !data[field]);
    if (missing.length > 0) {
      throw new Error(`Missing required fields: ${missing.join(', ')}`);
    }
  }

  /**
   * Validate email format
   * @param {string} email - Email to validate
   * @throws {Error} If email format is invalid
   */
  validateEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      throw new Error('Invalid email format');
    }
  }

  /**
   * Sanitize string input
   * @param {string} input - Input to sanitize
   * @returns {string} Sanitized input
   */
  sanitizeString(input) {
    if (typeof input !== 'string') return input;
    return input.trim();
  }
}
