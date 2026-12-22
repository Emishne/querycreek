/**
 * Timeframe Constants
 * 
 * Centralized timeframe/time period definitions for filtering queries.
 * Used for date-based filtering across the application.
 * 
 * @module lib/constants/timeframes
 */

/**
 * Available time period options for filtering
 * @type {string[]}
 */
export const TIME_PERIODS = [
  "Last week",
  "Last month",
  "Last 3 months",
  "Last 6 months",
  "All time"
];

/**
 * Default time period for initial page loads
 * @type {string}
 */
export const DEFAULT_TIME_PERIOD = "Last 6 months";

/**
 * Get date range for a specific time period
 * @param {string} timePeriod - The time period string
 * @returns {{start: Date|null, end: Date}} Date range object
 */
export function getDateRangeForPeriod(timePeriod) {
  const now = new Date();
  let startDate = null;

  switch (timePeriod) {
    case "Last week":
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      break;
    case "Last month":
      startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      break;
    case "Last 3 months":
      startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
      break;
    case "Last 6 months":
      startDate = new Date(now.getTime() - 180 * 24 * 60 * 60 * 1000);
      break;
    case "All time":
    default:
      startDate = null; // No start date filter
      break;
  }

  return {
    start: startDate,
    end: now
  };
}

/**
 * Get ISO string for start date of time period (for database queries)
 * @param {string} timePeriod - The time period string
 * @returns {string|null} ISO date string or null for "All time"
 */
export function getStartDateISO(timePeriod) {
  const range = getDateRangeForPeriod(timePeriod);
  return range.start ? range.start.toISOString() : null;
}

/**
 * Get number of days for a time period
 * @param {string} timePeriod - The time period string
 * @returns {number|null} Number of days, or null for "All time"
 */
export function getDaysForPeriod(timePeriod) {
  switch (timePeriod) {
    case "Last week":
      return 7;
    case "Last month":
      return 30;
    case "Last 3 months":
      return 90;
    case "Last 6 months":
      return 180;
    case "All time":
    default:
      return null;
  }
}

/**
 * Check if a time period is "All time"
 * @param {string} timePeriod - The time period string
 * @returns {boolean} True if period is "All time"
 */
export function isAllTime(timePeriod) {
  return timePeriod === "All time";
}
