/**
 * Constants Barrel Export
 * 
 * Central export point for all application constants.
 * This provides a clean, single import point for all constant definitions.
 * 
 * @module lib/constants
 * 
 * @example
 * // Import all constants
 * import { GENRES, RESPONSE_TYPES, TIME_PERIODS } from '@/lib/constants';
 * 
 * @example
 * // Import specific constants
 * import { GENRES, SUBGENRES } from '@/lib/constants';
 */

// Genre-related constants and utilities
export {
  GENRES,
  SUBGENRES,
  SUBGENRE_COLORS,
  GENRES_WITH_ALL,
  getGenreColors,
  hasSubgenres,
  getSubgenres
} from './genres';

// Response type constants and utilities
export {
  RESPONSE_TYPES,
  RESPONSE_STATUS_OPTIONS,
  RESPONSE_VALUES,
  isSuccessResponse,
  isRejection,
  getResponseLabel
} from './responseTypes';

// Feedback type constants and utilities
export {
  FEEDBACK_OPTIONS,
  FEEDBACK_TYPE_OPTIONS,
  FEEDBACK_VALUES,
  categorizeFeedback,
  matchesFeedbackType,
  getDetailedFeedbackThreshold
} from './feedbackTypes';

// Timeframe constants and utilities
export {
  TIME_PERIODS,
  DEFAULT_TIME_PERIOD,
  getDateRangeForPeriod,
  getStartDateISO,
  getDaysForPeriod,
  isAllTime
} from './timeframes';

// Display limit constants
export {
  DASHBOARD_WATCHLIST_LIMIT,
  DASHBOARD_RECENT_QUERIES_LIMIT
} from './displayLimits';
