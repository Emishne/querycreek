import { BaseService } from './base';

// Email is deliberately not readable from this table; use the auth user's email.
const PROFILE_COLUMNS = 'id, user_id, username, created_at, is_admin';

/**
 * User service handling user profile and account operations
 */
export class UserService extends BaseService {
  /**
   * Get user profile by user ID
   * @param {string} userId - User ID
   * @returns {Promise<Object|null>}
   */
  async getProfile(userId) {
    const supabase = await this.getSupabaseClient();
    
    try {
      const { data, error } = await supabase
        .from('users')
        .select(PROFILE_COLUMNS)
        .eq('id', userId)
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      this.handleError(error, 'UserService.getProfile');
    }
  }

  /**
   * Update user profile
   * @param {string} userId - User ID
   * @param {Object} updates - Fields to update
   * @returns {Promise<Object>}
   */
  async updateProfile(userId, updates) {
    const supabase = await this.getSupabaseClient();
    
    try {
      // Sanitize string inputs
      const sanitizedUpdates = {};
      for (const [key, value] of Object.entries(updates)) {
        sanitizedUpdates[key] = typeof value === 'string' ? this.sanitizeString(value) : value;
      }

      const { data, error } = await supabase
        .from('users')
        .update(sanitizedUpdates)
        .eq('id', userId)
        .select(PROFILE_COLUMNS)
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      this.handleError(error, 'UserService.updateProfile');
    }
  }

  /**
   * Get user by username using secure RPC function
   * Returns only id and username (no sensitive data)
   * Note: RPC function returns 'user_id' which we map to 'id' for consistency
   * @param {string} username - Username
   * @returns {Promise<Object|null>}
   */
  async getByUsername(username) {
    const supabase = await this.getSupabaseClient();
    
    try {
      // Use the secure RPC function that only returns id and username
      const { data, error } = await supabase.rpc('get_user_by_username', {
        lookup_username: username
      });

      if (error) throw error;
      
      // Validate exactly one result (username is unique)
      if (!data || data.length === 0) {
        return null;
      }
      
      if (data.length > 1) {
        // This should never happen due to UNIQUE constraint on username
        // Log minimal info for debugging - avoid exposing user IDs in logs
        // Generate a reference ID for investigation
        const referenceId = `INTEGRITY-${Date.now()}-${Math.random().toString(36).substring(7)}`;
        this.logger.error('DATA INTEGRITY ERROR', {
          referenceId,
          errorType: 'duplicate_username',
          username,
          recordCount: data.length
          // Note: User IDs intentionally omitted from logs for privacy
          // Use referenceId to investigate via direct database query if needed
        });
        throw new Error(`Data integrity error: multiple users with same username (ref: ${referenceId})`);
      }
      
      // Map 'user_id' from RPC response to 'id' for consistency with other service methods
      return {
        id: data[0].user_id,
        username: data[0].username
      };
    } catch (error) {
      this.handleError(error, 'UserService.getByUsername');
    }
  }

  /**
   * Check if username is available using secure RPC function
   * @param {string} username - Username to check
   * @returns {Promise<{available: boolean, error?: string, message?: string}>}
   */
  async checkUsernameAvailability(username) {
    const supabase = await this.getSupabaseClient();
    
    try {
      // Use the secure RPC function that returns detailed validation info
      const { data, error } = await supabase.rpc('check_username_available', {
        check_username: username
      });

      if (error) {
        // Database error - distinguish from "username taken" scenario
        this.logger.error('Database error checking username availability:', error);
        return {
          available: false,
          error: 'database_error',
          message: 'Unable to check username availability. Please try again.'
        };
      }
      
      // RPC returns JSONB with { available, error, message }
      return {
        available: data?.available === true,
        error: data?.error || null,
        message: data?.message || null
      };
    } catch (error) {
      // Unexpected error - log but return user-friendly response
      this.logger.error('Unexpected error checking username availability:', error);
      return {
        available: false,
        error: 'unexpected_error',
        message: 'An unexpected error occurred. Please try again.'
      };
    }
  }

  /**
   * Get user statistics
   * @param {string} userId - User ID
   * @returns {Promise<Object>}
   */
  async getStats(userId) {
    const supabase = await this.getSupabaseClient();
    
    try {
      // Get query count
      const { data: queries, error: queriesError } = await supabase
        .from('query_letters')
        .select('id, response_type')
        .eq('user_id', userId);

      if (queriesError) throw queriesError;

      // Get followed agents count
      const { data: follows, error: followsError } = await supabase
        .from('agent_follows')
        .select('id')
        .eq('user_id', userId);

      if (followsError) throw followsError;

      // Calculate stats
      const totalQueries = queries?.length || 0;
      const partialRequests = queries?.filter(q => q.response_type?.toLowerCase() === 'partial request').length || 0;
      const fullRequests = queries?.filter(q => q.response_type?.toLowerCase() === 'full request').length || 0;
      const followedAgents = follows?.length || 0;

      return {
        totalQueries,
        partialRequests,
        fullRequests,
        followedAgents
      };
    } catch (error) {
      this.handleError(error, 'UserService.getStats');
    }
  }

  /**
   * Create user profile
   * @param {string} userId - User ID
   * @param {Object} profileData - Profile data
   * @returns {Promise<Object>}
   */
  async createProfile(userId, profileData) {
    const supabase = await this.getSupabaseClient();
    
    try {
      this.validateRequired({ username: profileData.username }, ['username']);

      const { data, error } = await supabase
        .from('users')
        .insert([{
          id: userId,
          username: this.sanitizeString(profileData.username),
          created_at: new Date().toISOString()
        }])
        .select(PROFILE_COLUMNS)
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      this.handleError(error, 'UserService.createProfile');
    }
  }

  /**
   * Create or update user record (for auth callback)
   * @param {string} userId - User ID
   * @param {string} username - Username
   * @returns {Promise<Object>}
   */
  async createOrUpdate(userId, username) {
    const supabase = await this.getSupabaseClient();
    
    try {
      this.validateRequired({ userId, username }, ['userId', 'username']);

      const { data, error } = await supabase
        .from('users')
        .upsert([{
          id: userId,
          username: this.sanitizeString(username),
          created_at: new Date().toISOString()
        }], {
          onConflict: 'id',
          ignoreDuplicates: false
        })
        .select(PROFILE_COLUMNS)
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      this.handleError(error, 'UserService.createOrUpdate');
    }
  }

  /**
   * Delete user account (requires admin privileges)
   * @param {string} userId - User ID to delete
   * @returns {Promise<void>}
   */
  async deleteAccount(userId) {
    const supabase = await this.getSupabaseClient();
    
    try {
      // Delete from users table (should cascade to other tables if properly configured)
      const { error } = await supabase
        .from('users')
        .delete()
        .eq('id', userId);

      if (error) throw error;
    } catch (error) {
      this.handleError(error, 'UserService.deleteAccount');
    }
  }

  /**
   * Get user's query letters
   * @param {string} userId - User ID
   * @param {number} limit - Maximum results to return
   * @returns {Promise<Array>}
   */
  async getQueries(userId, limit = 50) {
    const supabase = await this.getSupabaseClient();
    
    try {
      const { data, error } = await supabase
        .from('query_letters')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) throw error;
      return data || [];
    } catch (error) {
      this.handleError(error, 'UserService.getQueries');
    }
  }
}

export const userService = new UserService();
