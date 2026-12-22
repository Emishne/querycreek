/**
 * Response Type Constants
 * 
 * Centralized response type definitions for query letter submissions.
 * Includes all possible agent response statuses and related configurations.
 * 
 * @module lib/constants/responseTypes
 */

/**
 * All available response types (for filtering with "All Types" option)
 * @type {string[]}
 */
export const RESPONSE_TYPES = [
  "All Types",
  "Full request",
  "Partial request",
  "No response",
  "Signed",
  "Rejection"
];

/**
 * Response status options for submission forms (without "All Types")
 * @type {Array<{value: string, label: string}>}
 */
export const RESPONSE_STATUS_OPTIONS = [
  { value: "Full request", label: "Full request" },
  { value: "Partial request", label: "Partial request" },
  { value: "No response", label: "No response" },
  { value: "Signed", label: "Signed" },
  { value: "Rejection", label: "Rejection" }
];

/**
 * Response type values only (no "All Types", for database storage)
 * @type {string[]}
 */
export const RESPONSE_VALUES = [
  "Full request",
  "Partial request",
  "No response",
  "Signed",
  "Rejection"
];

/**
 * Check if a response type indicates success
 * @param {string} responseType - The response type to check
 * @returns {boolean} True if response indicates success
 */
export function isSuccessResponse(responseType) {
  const normalized = responseType?.toLowerCase();
  return normalized === 'full request' || 
         normalized === 'partial request' || 
         normalized === 'signed';
}

/**
 * Check if a response type indicates rejection
 * @param {string} responseType - The response type to check
 * @returns {boolean} True if response indicates rejection
 */
export function isRejection(responseType) {
  const normalized = responseType?.toLowerCase();
  return normalized === 'rejection' || 
         normalized === 'form rejection' || 
         normalized === 'personal rejection';
}

/**
 * Get display label for a response type
 * @param {string} responseType - The response type
 * @returns {string} Formatted display label
 */
export function getResponseLabel(responseType) {
  if (!responseType) return 'NO RESPONSE';
  return responseType.toUpperCase();
}
