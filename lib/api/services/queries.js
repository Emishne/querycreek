import { BaseService } from './base';
import { escapeWildcards } from '../utils/sql';
import { authService } from './auth';

/**
 * Query letters service handling all query letter operations
 */
export class QueryService extends BaseService {
  /**
   * Create a new query letter
   * @param {Object} queryData - Query letter data
   * @param {string} userId - User ID creating the query
   * @returns {Promise<Object>}
   */
  async create(queryData, userId) {
    const supabase = await this.getSupabaseClient();
    
    try {
      this.validateRequired(queryData, ['agent_name', 'genre', 'response_type']);

      const { data, error } = await supabase
        .from('query_letters')
        .insert([{
          ...queryData,
          user_id: userId,
          created_at: new Date().toISOString()
        }])
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      this.handleError(error, 'QueryService.create');
    }
  }

  /**
   * Get query letter by ID
   * @param {string} queryId - Query ID
   * @returns {Promise<Object|null>}
   */
  async getById(queryId) {
    const supabase = await this.getSupabaseClient();
    
    try {
      const { data, error } = await supabase
        .from('public_query_letters')
        .select('*')
        .eq('id', queryId)
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      this.handleError(error, 'QueryService.getById');
    }
  }

  /**
   * List query letters with filters
   * @param {Object} filters - Filter options
   * @returns {Promise<{data: Array, count: number}>}
   */
  async list(filters = {}) {
    const supabase = await this.getSupabaseClient();
    
    try {
      let query = supabase
        .from('public_query_letters')
        .select('*', { count: 'exact' });

      // Apply filters
      if (filters.genre) {
        query = query.eq('genre', filters.genre);
      }
      if (filters.responseType) {
        query = query.eq('response_type', filters.responseType);
      }
      if (filters.agentName) {
        // SECURITY: Escape wildcards to prevent injection
        const escapedAgentName = escapeWildcards(filters.agentName);
        query = query.ilike('agent_name', `%${escapedAgentName}%`);
      }
      if (filters.userId) {
        query = query.eq('user_id', filters.userId);
      }
      if (filters.ageCategory) {
        query = query.eq('age_category', filters.ageCategory);
      }

      // Sorting
      const sortBy = filters.sortBy || 'created_at';
      const sortOrder = filters.sortOrder || 'desc';
      query = query.order(sortBy, { ascending: sortOrder === 'asc' });

      // Pagination
      if (filters.limit) {
        query = query.limit(filters.limit);
      }
      if (filters.offset) {
        query = query.range(filters.offset, filters.offset + (filters.limit || 10) - 1);
      }

      const { data, error, count } = await query;

      if (error) throw error;
      return { data: data || [], count };
    } catch (error) {
      this.handleError(error, 'QueryService.list');
    }
  }

  /**
   * Update a query letter
   * @param {string} queryId - Query ID
   * @param {Object} updates - Fields to update
   * @param {string} userId - User ID making the update
   * @returns {Promise<Object>}
   */
  async update(queryId, updates, userId) {
    const supabase = await this.getSupabaseClient();
    
    try {
      // Verify ownership
      const { data: existing } = await supabase
        .from('query_letters')
        .select('user_id')
        .eq('id', queryId)
        .single();

      if (!existing || existing.user_id !== userId) {
        throw new Error('Unauthorized');
      }

      const { data, error } = await supabase
        .from('query_letters')
        .update(updates)
        .eq('id', queryId)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      this.handleError(error, 'QueryService.update');
    }
  }

  /**
   * Delete a query letter
   * @param {string} queryId - Query ID
   * @returns {Promise<void>}
   */
  async delete(queryId) {
    const supabase = await this.getSupabaseClient();
    
    try {
      // Get authenticated user using authService (handles auth errors gracefully)
      const user = await authService.getCurrentUser();
      
      if (!user) {
        const error = new Error('You must be logged in to delete a query');
        error.status = 401;
        throw error;
      }

      // Verify ownership - use maybeSingle() to differentiate "not found" from errors
      const { data: existing, error: selectError } = await supabase
        .from('query_letters')
        .select('user_id')
        .eq('id', queryId)
        .maybeSingle();

      if (selectError) {
        throw selectError;
      }

      if (!existing) {
        const error = new Error('Query not found');
        error.status = 404;
        throw error;
      }

      if (existing.user_id !== user.id) {
        const error = new Error('You can only delete your own queries');
        error.status = 403;
        throw error;
      }

      const { error: deleteError } = await supabase
        .from('query_letters')
        .delete()
        .eq('id', queryId);

      if (deleteError) throw deleteError;
    } catch (error) {
      this.handleError(error, 'QueryService.delete');
    }
  }

  /**
   * Get comments for a query
   * @param {string} queryId - Query ID
   * @returns {Promise<Array>}
   */
  async getComments(queryId) {
    const supabase = await this.getSupabaseClient();
    
    try {
      const { data, error } = await supabase
        .from('query_comments')
        .select(`
          *,
          users!query_comments_user_id_fkey(username)
        `)
        .eq('query_id', queryId)
        .order('created_at', { ascending: true });

      if (error) throw error;
      return data || [];
    } catch (error) {
      this.handleError(error, 'QueryService.getComments');
    }
  }

  /**
   * Add a comment to a query
   * @param {string} queryId - Query ID
   * @param {string} commentText - Comment text
   * @param {string} userId - User ID adding comment
   * @returns {Promise<Object>}
   */
  async addComment(queryId, commentText, userId) {
    const supabase = await this.getSupabaseClient();
    
    try {
      this.validateRequired({ commentText }, ['commentText']);

      const { data, error } = await supabase
        .from('query_comments')
        .insert([{
          query_id: queryId,
          user_id: userId,
          comment_text: this.sanitizeString(commentText),
          created_at: new Date().toISOString()
        }])
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      this.handleError(error, 'QueryService.addComment');
    }
  }

  /**
   * Toggle like on a query
   * @param {string} queryId - Query ID
   * @param {string} userId - User ID toggling like
   * @returns {Promise<{liked: boolean}>}
   */
  async toggleLike(queryId, userId) {
    const supabase = await this.getSupabaseClient();
    
    try {
      // Check if already liked - use maybeSingle() to return null instead of throwing when not found
      const { data: existing, error: selectError } = await supabase
        .from('query_likes')
        .select('id')
        .eq('query_id', queryId)
        .eq('user_id', userId)
        .maybeSingle();

      if (selectError) throw selectError;

      if (existing) {
        // Unlike
        const { error } = await supabase
          .from('query_likes')
          .delete()
          .eq('query_id', queryId)
          .eq('user_id', userId);

        if (error) throw error;
        return { liked: false };
      } else {
        // Like
        const { error } = await supabase
          .from('query_likes')
          .insert([{
            query_id: queryId,
            user_id: userId
          }]);

        if (error) throw error;
        return { liked: true };
      }
    } catch (error) {
      this.handleError(error, 'QueryService.toggleLike');
    }
  }

  /**
   * Get like count for a query
   * @param {string} queryId - Query ID
   * @returns {Promise<number>}
   */
  async getLikeCount(queryId) {
    const supabase = await this.getSupabaseClient();
    
    try {
      const { data, error } = await supabase
        .from('query_likes')
        .select('id')
        .eq('query_id', queryId);

      if (error) throw error;
      return data?.length || 0;
    } catch (error) {
      this.logger.warn('QueryService.getLikeCount error:', error);
      return 0;
    }
  }

  /**
   * Get user's like status for a query
   * @param {string} queryId - Query ID
   * @param {string} userId - User ID
   * @returns {Promise<boolean>}
   */
  async getUserLikeStatus(queryId, userId) {
    const supabase = await this.getSupabaseClient();
    
    try {
      const { data } = await supabase
        .from('query_likes')
        .select('id')
        .eq('query_id', queryId)
        .eq('user_id', userId)
        .maybeSingle();

      return !!data;
    } catch (error) {
      return false;
    }
  }

  /**
   * Toggle like on a comment
   * @param {string} commentId - Comment ID
   * @param {string} userId - User ID toggling like
   * @returns {Promise<{liked: boolean}>}
   */
  async toggleCommentLike(commentId, userId) {
    const supabase = await this.getSupabaseClient();
    
    try {
      // Check if already liked - use maybeSingle() to return null instead of throwing when not found
      const { data: existing, error: selectError } = await supabase
        .from('comment_likes')
        .select('id')
        .eq('comment_id', commentId)
        .eq('user_id', userId)
        .maybeSingle();

      if (selectError) throw selectError;

      if (existing) {
        // Unlike
        const { error } = await supabase
          .from('comment_likes')
          .delete()
          .eq('comment_id', commentId)
          .eq('user_id', userId);

        if (error) throw error;
        return { liked: false };
      } else {
        // Like
        const { error } = await supabase
          .from('comment_likes')
          .insert([{
            comment_id: commentId,
            user_id: userId
          }]);

        if (error) throw error;
        return { liked: true };
      }
    } catch (error) {
      this.handleError(error, 'QueryService.toggleCommentLike');
    }
  }

  /**
   * Get recent queries
   * @param {number} limit - Number of queries to fetch
   * @returns {Promise<Array>}
   */
  async getRecent(limit = 10) {
    const supabase = await this.getSupabaseClient();
    
    try {
      const { data, error } = await supabase
        .from('public_query_letters')
        .select(`
          id,
          genre,
          agent_name,
          response_type,
          submit_anonymously,
          user_id,
          created_at
        `)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) throw error;
      return data || [];
    } catch (error) {
      this.handleError(error, 'QueryService.getRecent');
    }
  }
}

export const queryService = new QueryService();
