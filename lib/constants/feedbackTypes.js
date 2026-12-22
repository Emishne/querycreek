/**
 * Feedback Type Constants
 * 
 * Centralized feedback type definitions for agent responses.
 * Used for categorizing and filtering agent feedback.
 * 
 * @module lib/constants/feedbackTypes
 */

/**
 * All available feedback options (for filtering with "All Types" option)
 * @type {string[]}
 */
export const FEEDBACK_OPTIONS = [
  "All Types",
  "Detailed Feedback",
  "Some Feedback", 
  "No Feedback"
];

/**
 * Feedback type options for submission forms
 * @type {Array<{value: string, label: string}>}
 */
export const FEEDBACK_TYPE_OPTIONS = [
  { value: "Some feedback", label: "Some feedback" },
  { value: "Detailed feedback", label: "Detailed feedback" },
  { value: "No feedback", label: "No feedback" }
];

/**
 * Feedback type values only (for database storage)
 * @type {string[]}
 */
export const FEEDBACK_VALUES = [
  "Some feedback",
  "Detailed feedback",
  "No feedback"
];

/**
 * Determine feedback type based on feedback text length
 * @param {string} feedbackText - The agent feedback text
 * @returns {string} Feedback type classification
 */
export function categorizeFeedback(feedbackText) {
  if (!feedbackText || feedbackText.trim().length === 0) {
    return "No feedback";
  }
  
  const length = feedbackText.trim().length;
  
  if (length > 100) {
    return "Detailed feedback";
  }
  
  return "Some feedback";
}

/**
 * Check if feedback text matches a specific feedback type
 * @param {string} feedbackText - The agent feedback text
 * @param {string} feedbackType - The feedback type to match against
 * @returns {boolean} True if feedback matches the type
 */
export function matchesFeedbackType(feedbackText, feedbackType) {
  const actualType = categorizeFeedback(feedbackText);
  
  // Normalize comparison
  const normalizedActual = actualType.toLowerCase();
  const normalizedExpected = feedbackType.toLowerCase();
  
  return normalizedActual === normalizedExpected;
}

/**
 * Get feedback length threshold for detailed feedback
 * @returns {number} Character count threshold
 */
export function getDetailedFeedbackThreshold() {
  return 100;
}
