/**
 * Utilities Barrel Export
 * 
 * Central export point for all utility functions.
 * This provides a clean, single import point for all utility definitions.
 * 
 * @module lib/utils
 * 
 * @example
 * // Import all utilities
 * import { getResponseTypeColor, formatDate, fetchWatchlistData } from '@/lib/utils';
 * 
 * @example
 * // Import specific utilities
 * import { getTimeAgo, calculateDaysBetween } from '@/lib/utils';
 */

// Style utilities
export {
  getResponseTypeColor,
  getResponseIcon,
  getResponseAbbreviation,
  getBadgeStyle,
  getMetricColors,
  getSpinnerClasses
} from './styleUtils';

// Date utilities
export {
  getTimeAgo,
  formatDate,
  calculateDaysBetween,
  formatDateTime,
  formatMessageDate
} from './dateUtils';

// Data fetching utilities
export {
  fetchWatchlistData,
  fetchFollowedAgentsCount,
  fetchMyShares,
  fetchUsername,
  fetchLikeCounts,
  fetchUsernames,
  fetchRecentQueries,
  fetchUnreadCount
} from './dataFetching';
