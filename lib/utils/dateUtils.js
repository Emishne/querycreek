/**
 * Date Utilities
 * 
 * Centralized date formatting and manipulation utilities using date-fns.
 * Provides consistent date handling across the application.
 * 
 * @module lib/utils/dateUtils
 */

import {
  format,
  parseISO,
  isValid,
  differenceInCalendarDays,
  differenceInWeeks,
  differenceInMonths,
  differenceInYears,
  differenceInHours,
} from 'date-fns';

/**
 * Parse a date input (string or Date) into a valid Date object
 * Handles YYYY-MM-DD strings as local dates to avoid timezone issues
 * 
 * @param {string|Date} date - The date to parse
 * @returns {Date|null} Parsed Date object or null if invalid
 * @private
 */
function parseDate(date) {
  if (!date) return null;
  
  if (date instanceof Date) {
    return isValid(date) ? date : null;
  }
  
  if (typeof date === 'string') {
    // Handle YYYY-MM-DD format as local date (not UTC)
    if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      const [year, month, day] = date.split('-').map(num => parseInt(num, 10));
      
      // Validate month is 1-12
      if (month < 1 || month > 12) return null;
      
      const parsed = new Date(year, month - 1, day);
      
      // Validate the date components match (catches invalid dates like Feb 30)
      if (
        parsed.getFullYear() !== year ||
        parsed.getMonth() !== month - 1 ||
        parsed.getDate() !== day
      ) {
        return null;
      }
      
      return parsed;
    }
    
    // Handle ISO strings and other formats
    const parsed = parseISO(date);
    return isValid(parsed) ? parsed : null;
  }
  
  return null;
}

/**
 * Get human-readable "time ago" string
 * @param {string|Date} date - The date to format
 * @returns {string} Human-readable time ago string
 */
export function getTimeAgo(date) {
  const parsed = parseDate(date);
  if (!parsed) return 'Unknown';
  
  const now = new Date();
  const diffInDays = differenceInCalendarDays(now, parsed);
  
  if (diffInDays === 0) return 'Today';
  if (diffInDays === 1) return 'Yesterday';
  if (diffInDays < 7) return `${diffInDays} days ago`;
  
  const weeks = differenceInWeeks(now, parsed);
  if (diffInDays < 30) {
    return weeks === 1 ? '1 week ago' : `${weeks} weeks ago`;
  }
  
  const months = differenceInMonths(now, parsed);
  if (diffInDays < 365) {
    return months === 1 ? '1 month ago' : `${months} months ago`;
  }
  
  const years = differenceInYears(now, parsed);
  return years === 1 ? '1 year ago' : `${years} years ago`;
}

/**
 * Format date to localized string
 * @param {string|Date} date - The date to format
 * @param {string} formatType - Format type ('short', 'long', 'medium')
 * @returns {string} Formatted date string
 */
export function formatDate(date, formatType = 'short') {
  if (!date) return 'N/A';
  
  const parsed = parseDate(date);
  if (!parsed) return 'Invalid Date';
  
  switch (formatType) {
    case 'short':
      return format(parsed, 'MMM d, yyyy');
    case 'long':
      return format(parsed, 'EEEE, MMMM d, yyyy');
    case 'medium':
      return format(parsed, 'MMMM d, yyyy');
    default:
      return format(parsed, 'MMM d, yyyy');
  }
}

/**
 * Calculate number of calendar days between two dates
 * 
 * @param {string|Date} startDate - Start date
 * @param {string|Date} endDate - End date
 * @returns {number} Number of calendar days between dates
 */
export function calculateDaysBetween(startDate, endDate) {
  const start = parseDate(startDate);
  const end = parseDate(endDate);
  
  if (!start || !end) return 0;
  
  return differenceInCalendarDays(end, start);
}

/**
 * Format date with time
 * @param {string|Date} date - The date to format
 * @returns {string} Formatted date and time string
 */
export function formatDateTime(date) {
  if (!date) return 'N/A';
  
  const parsed = parseDate(date);
  if (!parsed) return 'Invalid Date';
  
  return format(parsed, 'MMM d, yyyy h:mm a');
}

/**
 * Format date for messaging UI (shows time if recent, weekday if this week, date otherwise)
 * @param {string|Date} dateString - The date to format
 * @returns {string} Formatted date string optimized for messaging UI
 */
export function formatMessageDate(dateString) {
  if (!dateString) return '';
  
  const parsed = parseDate(dateString);
  if (!parsed) return '';
  
  const now = new Date();
  const diffInHrs = differenceInHours(now, parsed);

  if (diffInHrs < 24) {
    return format(parsed, 'h:mm a');
  } else if (diffInHrs < 168) { // Less than a week
    return format(parsed, 'EEE');
  } else {
    return format(parsed, 'MMM d');
  }
}

/**
 * Format date as relative time (alias for getTimeAgo for semantic clarity)
 * @param {string|Date} date - The date to format
 * @returns {string} Human-readable relative time string
 */
export function formatRelativeTime(date) {
  return getTimeAgo(date);
}
