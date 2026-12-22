/**
 * Style Utilities
 * 
 * Centralized styling utilities for consistent UI across the application.
 * Handles color schemes, badges, and visual indicators.
 * 
 * @module lib/utils/styleUtils
 */

/**
 * Get Tailwind CSS classes for response type badge styling
 * @param {string} responseType - The response type
 * @returns {string} Tailwind CSS class string
 */
export function getResponseTypeColor(responseType) {
  const type = responseType?.toLowerCase();
  
  switch (type) {
    case 'full request':
      return 'bg-green-100 text-green-700 border-green-200';
    case 'partial request':
      return 'bg-blue-100 text-blue-700 border-blue-200';
    case 'signed':
      return 'bg-purple-100 text-purple-700 border-purple-200';
    case 'rejection':
    case 'form rejection':
      return 'bg-red-100 text-red-700 border-red-200';
    case 'personal rejection':
      return 'bg-yellow-100 text-yellow-700 border-yellow-200';
    case 'no response':
      return 'bg-gray-100 text-gray-700 border-gray-200';
    default:
      return 'bg-gray-100 text-gray-700 border-gray-200';
  }
}

/**
 * Get emoji icon for response type
 * @param {string} responseType - The response type
 * @returns {string} Emoji icon
 */
export function getResponseIcon(responseType) {
  const type = responseType?.toLowerCase();
  
  switch (type) {
    case 'full request':
      return '✅';
    case 'partial request':
      return '📄';
    case 'signed':
      return '🎉';
    case 'rejection':
    case 'form rejection':
    case 'personal rejection':
      return '❌';
    case 'no response':
      return '⏳';
    default:
      return '📝';
  }
}

/**
 * Get abbreviated text for response type
 * @param {string} responseType - The response type
 * @returns {string} Abbreviated response type (e.g., "FR" for Full Request)
 */
export function getResponseAbbreviation(responseType) {
  const type = responseType?.toLowerCase();
  
  switch (type) {
    case 'full request':
      return 'FR';
    case 'partial request':
      return 'PR';
    case 'signed':
      return 'SN';
    case 'rejection':
      return 'RJ';
    case 'no response':
      return 'NR';
    default:
      return 'QR';
  }
}

/**
 * Get badge style configuration for response type
 * @param {string} responseType - The response type
 * @returns {{color: string, icon: string, abbr: string}} Badge style object
 */
export function getBadgeStyle(responseType) {
  return {
    color: getResponseTypeColor(responseType),
    icon: getResponseIcon(responseType),
    abbr: getResponseAbbreviation(responseType)
  };
}

/**
 * Get color classes for success metrics
 * @param {string} metricType - Type of metric (e.g., 'shares', 'requests', 'agents')
 * @returns {{bg: string, text: string, icon: string}} Color configuration
 */
export function getMetricColors(metricType) {
  const configs = {
    shares: {
      bg: 'bg-purple-100',
      text: 'text-purple-600',
      icon: '📝'
    },
    full_requests: {
      bg: 'bg-green-100',
      text: 'text-green-600',
      icon: '✅'
    },
    partial_requests: {
      bg: 'bg-blue-100',
      text: 'text-blue-600',
      icon: '📄'
    },
    agents: {
      bg: 'bg-purple-100',
      text: 'text-purple-600',
      icon: '👀'
    },
    default: {
      bg: 'bg-gray-100',
      text: 'text-gray-600',
      icon: '📊'
    }
  };

  return configs[metricType] || configs.default;
}

/**
 * Get loading spinner classes
 * @param {string} size - Size variant ('sm', 'md', 'lg')
 * @returns {string} Tailwind CSS class string
 */
export function getSpinnerClasses(size = 'md') {
  const sizes = {
    sm: 'h-4 w-4 border-2',
    md: 'h-8 w-8 border-2',
    lg: 'h-12 w-12 border-b-2'
  };

  const sizeClass = sizes[size] || sizes.md;
  return `animate-spin rounded-full ${sizeClass} border-purple-600`;
}
