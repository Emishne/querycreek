/**
 * Data Fetching Utilities
 * 
 * Centralized data fetching functions using the API layer.
 * Provides consistent data access patterns across the application.
 * 
 * @module lib/utils/dataFetching
 */

import { queryApi, agentApi, messageApi, userApi } from '@/lib/api/frontend';
import logger from '@/lib/logger';

/**
 * Fetch watchlist data for the authenticated user
 * Returns list of followed agents with notification status
 * Authentication handled via session cookies
 * @param {number|null} limit - Optional limit on number of results
 * @param {number|null} offset - Optional offset for pagination
 * @returns {Promise<Array>} Array of watchlist items
 */
export async function fetchWatchlistData(limit = null, offset = null) {
  try {
    logger.debug('Fetching watchlist data', { limit, offset });
    
    const watchlist = await agentApi.getWatchlist(limit, offset);
    logger.debug('Watchlist fetched successfully', { count: watchlist?.length || 0 });
    
    return watchlist || [];
  } catch (error) {
    logger.error("Error fetching watchlist data:", error);
    return [];
  }
}

/**
 * Fetch count of agents a user is following
 * Note: This requires a dedicated API endpoint for full functionality
 * @param {string} userId - The user ID
 * @returns {Promise<number>} Count of followed agents
 */
export async function fetchFollowedAgentsCount(userId) {
  try {
    logger.debug('Fetching followed agents count', { userId });
    const { agentApi } = await import('@/lib/api/frontend');
    const count = await agentApi.getFollowedCount();
    return count;
  } catch (error) {
    logger.error("Error fetching followed agents count:", error);
    return 0;
  }
}

/**
 * Fetch user's shared query letters
 * @param {string} userId - The user ID
 * @returns {Promise<Array>} Array of query letters
 */
export async function fetchMyShares(userId) {
  try {
    logger.debug('Fetching my shares', { userId });
    
    const { data } = await queryApi.list({ userId, limit: 100 });
    
    logger.debug('My shares fetched successfully', { count: data?.length || 0 });
    return data || [];
  } catch (error) {
    logger.error("Error fetching my shares:", error);
    return [];
  }
}

/**
 * Fetch username for a user ID
 * @param {string} userId - The user ID
 * @returns {Promise<string>} Username or 'Unknown User'
 */
export async function fetchUsername(userId) {
  try {
    const profile = await userApi.getProfile();
    return profile?.username || 'Unknown User';
  } catch (error) {
    logger.error("Error fetching username:", error);
    return 'Unknown User';
  }
}

/**
 * Fetch like counts for multiple queries
 * @param {Array<{id: string}>} queries - Array of query objects with IDs
 * @returns {Promise<Array>} Queries with like counts added
 */
export async function fetchLikeCounts(queries) {
  try {
    if (!queries || queries.length === 0) {
      return [];
    }
    
    // Fetch like counts for each query via API
    const queriesWithLikes = await Promise.all(
      queries.map(async (query) => {
        try {
          const { count } = await queryApi.getLikeStatus(query.id);
          return { ...query, likeCount: count || 0 };
        } catch (error) {
          logger.debug("Error fetching like count for query", { queryId: query.id });
          return { ...query, likeCount: 0 };
        }
      })
    );
    
    return queriesWithLikes;
  } catch (error) {
    logger.info("Error fetching like counts, using default:", error);
    return queries.map(query => ({ ...query, likeCount: 0 }));
  }
}

/**
 * Fetch usernames for multiple user IDs
 * Note: Usernames are now included in query responses from the API
 * @param {Array<string>} userIds - Array of user IDs
 * @returns {Promise<Object>} Map of userId to username
 */
export async function fetchUsernames(userIds) {
  try {
    if (!userIds || userIds.length === 0) {
      return {};
    }
    
    // Usernames are now included in API responses
    // This function is kept for backwards compatibility
    logger.debug("fetchUsernames called - usernames should be in API responses");
    return {};
  } catch (error) {
    logger.error("Error fetching usernames:", error);
    return {};
  }
}

/**
 * Fetch recent queries with usernames
 * @param {number} limit - Number of queries to fetch
 * @returns {Promise<Array>} Array of query letters with usernames
 */
export async function fetchRecentQueries(limit = 10) {
  try {
    logger.debug('Fetching recent queries', { limit });
    
    const { data } = await queryApi.list({
      sortBy: 'created_at',
      sortOrder: 'desc',
      limit
    });

    if (!data || data.length === 0) {
      return [];
    }

    // Map to expected format with usernames
    const queriesWithUsernames = data.map(query => ({
      ...query,
      username: query.submit_anonymously ? 'Anonymous User' : (query.username || 'Unknown User')
    }));
    
    logger.debug('Recent queries fetched successfully', { count: queriesWithUsernames.length });
    return queriesWithUsernames;
  } catch (error) {
    logger.error("Error fetching recent queries:", error);
    return [];
  }
}

/**
 * Fetch unread message count for a user
 * Note: Unread count is now available from AuthContext
 * @param {string} userId - The user ID
 * @returns {Promise<number>} Count of unread messages
 */
export async function fetchUnreadCount(userId) {
  try {
    const messages = await messageApi.getInbox(1000);
    const unreadCount = messages?.filter(m => !m.is_read).length || 0;
    return unreadCount;
  } catch (error) {
    logger.error("Error fetching unread count:", error);
    return 0;
  }
}
