/**
 * SQL utility functions for safe query building
 */

/**
 * Escape SQL LIKE/ILIKE wildcards to prevent injection
 * @param {string} str - String to escape
 * @returns {string} Escaped string
 */
export function escapeWildcards(str) {
  if (typeof str !== 'string') return str;
  return str.replace(/[%_\\]/g, '\\$&');
}
