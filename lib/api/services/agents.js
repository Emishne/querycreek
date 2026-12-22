import { BaseService } from './base';
import { escapeWildcards } from '../utils/sql';

/**
 * Agent service handling agent-related operations
 */
export class AgentService extends BaseService {
  /**
   * Search for agents by name
   * @param {string} searchTerm - Search term
   * @param {number} limit - Maximum results to return
   * @returns {Promise<Array>}
   */
  async search(searchTerm, limit = 10) {
    const supabase = await this.getSupabaseClient();
    
    try {
      // SECURITY: Escape wildcards to prevent injection
      const escapedTerm = escapeWildcards(searchTerm);
      
      const { data, error } = await supabase
        .from('agents')
        .select('*')
        .ilike('name', `%${escapedTerm}%`)
        .limit(limit);

      if (error) throw error;
      return data || [];
    } catch (error) {
      this.handleError(error, 'AgentService.search');
    }
  }

  /**
   * Get all queries for a specific agent
   * @param {string} agentName - Agent name
   * @returns {Promise<Array>}
   */
  async getByName(agentName) {
    const supabase = await this.getSupabaseClient();
    
    try {
      const { data, error } = await supabase
        .from('public_query_letters')
        .select('*')
        .eq('agent_name', agentName)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data || [];
    } catch (error) {
      this.handleError(error, 'AgentService.getByName');
    }
  }

  /**
   * Toggle follow status for an agent
   * @param {string} agentName - Agent name
   * @param {string} userId - User ID
   * @param {string} followType - Follow type ('track' or other)
   * @returns {Promise<{following: boolean}>}
   */
  async toggleFollow(agentName, userId, followType = 'track') {
    const supabase = await this.getSupabaseClient();
    
    try {
      // Check if already following
      const { data: existing } = await supabase
        .from('agent_follows')
        .select('id, follow_type')
        .eq('agent_name', agentName)
        .eq('user_id', userId)
        .single();

      if (existing) {
        // Unfollow
        const { error } = await supabase
          .from('agent_follows')
          .delete()
          .eq('agent_name', agentName)
          .eq('user_id', userId);

        if (error) throw error;
        return { following: false };
      } else {
        // Follow
        const { error } = await supabase
          .from('agent_follows')
          .insert([{
            agent_name: agentName,
            user_id: userId,
            follow_type: followType
          }]);

        if (error) throw error;
        return { following: true, followType };
      }
    } catch (error) {
      this.handleError(error, 'AgentService.toggleFollow');
    }
  }

  /**
   * Get follow status for an agent
   * @param {string} agentName - Agent name
   * @param {string} userId - User ID
   * @returns {Promise<{following: boolean, followType?: string}>}
   */
  async getFollowStatus(agentName, userId) {
    const supabase = await this.getSupabaseClient();
    
    try {
      const { data } = await supabase
        .from('agent_follows')
        .select('follow_type')
        .eq('agent_name', agentName)
        .eq('user_id', userId)
        .single();

      return data 
        ? { following: true, followType: data.follow_type } 
        : { following: false };
    } catch (error) {
      return { following: false };
    }
  }

  /**
   * Get all agents a user is following
   * @param {string} userId - User ID
   * @returns {Promise<Array>}
   */
  async getFollowedAgents(userId) {
    const supabase = await this.getSupabaseClient();
    
    try {
      const { data, error } = await supabase
        .from('agent_follows')
        .select('agent_name, follow_type')
        .eq('user_id', userId);

      if (error) throw error;
      return data || [];
    } catch (error) {
      this.handleError(error, 'AgentService.getFollowedAgents');
    }
  }

  /**
   * Get count of followed agents for a user
   * @param {string} userId - User ID
   * @returns {Promise<number>}
   */
  async getFollowedCount(userId) {
    const supabase = await this.getSupabaseClient();
    
    try {
      const { count, error } = await supabase
        .from('agent_follows')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId);

      if (error) throw error;
      return count || 0;
    } catch (error) {
      this.logger.warn('AgentService.getFollowedCount error:', error);
      return 0;
    }
  }

  /**
   * Get watchlist data for a user
   * @param {string} userId - User ID
   * @param {number|null} limit - Optional limit on number of results
   * @param {number|null} offset - Optional offset for pagination
   * @returns {Promise<Array>}
   */
  async getWatchlist(userId, limit = null, offset = null) {
    const supabase = await this.getSupabaseClient();
    
    try {
      // Get all agents the user is following
      // Data model: Row exists = following, no need to filter by follow_type
      let query = supabase
        .from('agent_follows')
        .select('agent_name')
        .eq('user_id', userId)
        .order('agent_name', { ascending: true });

      // Apply pagination
      if (offset !== null && limit) {
        query = query.range(offset, offset + limit - 1);
      } else if (limit) {
        query = query.limit(limit);
      }

      const { data: followedAgents, error: followsError } = await query;

      if (followsError) throw followsError;
      if (!followedAgents || followedAgents.length === 0) {
        return [];
      }
      
      const followedAgentNames = followedAgents.map(f => f.agent_name);
      
      // Get notifications for these agents
      const { data: notifications } = await supabase
        .from('notifications')
        .select('agent_name, is_read, created_at')
        .eq('user_id', userId)
        .in('agent_name', followedAgentNames);
      
      // Get query counts and latest activity for each agent (all users)
      const { data: queryStats } = await supabase
        .from('public_query_letters')
        .select('agent_name, agency, created_at, user_id')
        .in('agent_name', followedAgentNames)
        .order('created_at', { ascending: false });
      
      // Aggregate query stats per agent
      const agentStats = {};
      queryStats?.forEach(q => {
        if (!agentStats[q.agent_name]) {
          agentStats[q.agent_name] = {
            queryCount: 0,
            myQueryCount: 0,
            lastActivity: q.created_at,
            agency: q.agency
          };
        }
        agentStats[q.agent_name].queryCount++;
        if (q.user_id === userId) {
          agentStats[q.agent_name].myQueryCount++;
        }
      });
      
      // Create watchlist items
      const watchlistItems = followedAgents.map(agent => {
        const hasUnread = notifications?.some(n => 
          n.agent_name === agent.agent_name && !n.is_read
        ) || false;
        
        const stats = agentStats[agent.agent_name] || { queryCount: 0, myQueryCount: 0, lastActivity: null, agency: null };
        
        return {
          id: `agent-${agent.agent_name}`,
          agentName: agent.agent_name,
          agency: stats.agency,
          hasUnread: hasUnread,
          queryCount: stats.queryCount,
          myQueryCount: stats.myQueryCount,
          lastActivity: stats.lastActivity,
          genre: null,
          responseType: null,
          dateQueried: null,
          username: null,
          isRead: true,
          createdAt: new Date().toISOString()
        };
      });
      
      return watchlistItems;
    } catch (error) {
      this.handleError(error, 'AgentService.getWatchlist');
    }
  }
}

export const agentService = new AgentService();
