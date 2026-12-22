import { NextResponse } from 'next/server';
import logger from '@/lib/logger';

const DATABASE_ERRORS = {
  PGRST116: { message: 'Not found', status: 404 },
  23505: { message: 'That already exists or is already taken', status: 409 },
  42501: { message: 'Insufficient permissions', status: 403 },
};

// PostgreSQL codes are five characters; PostgREST codes start with PGRST.
function isDatabaseError(error) {
  return typeof error?.code === 'string'
    && error.code !== 'P0001'
    && /^([0-9A-Z]{5}|PGRST\d+)$/.test(error.code);
}

/**
 * Read a numeric query parameter, falling back to a default and capping it
 * @param {string|null} value - Raw parameter value
 * @param {number} fallback - Value to use when missing or invalid
 * @param {number} min - Smallest allowed value
 * @param {number} max - Largest allowed value
 * @returns {number}
 */
export function parseBoundedInt(value, fallback, min, max) {
  const parsed = Number.parseInt(value ?? '', 10);
  if (Number.isNaN(parsed)) return fallback;
  return Math.min(Math.max(parsed, min), max);
}

/**
 * Create a successful JSON response
 * @param {*} data - Response data
 * @param {number} status - HTTP status code (default: 200)
 * @param {Object} headers - Optional headers to include in the response
 * @returns {NextResponse}
 */
export function successResponse(data, status = 200, headers = {}) {
  const response = NextResponse.json(data, { status });
  
  // Add any custom headers
  Object.entries(headers).forEach(([key, value]) => {
    response.headers.set(key, value);
  });
  
  return response;
}

/**
 * Create an error JSON response
 * @param {Error|Object} error - Error object or message
 * @param {number} status - HTTP status code (default: 500)
 * @returns {NextResponse}
 */
export function errorResponse(error, status = 500) {
  let message = error.message || error.error || 'Internal server error';
  const loggedMessage = message;

  // Database errors can reveal table and column names, so log the details
  // but send a generic message. P0001 is a message we raised ourselves.
  if (isDatabaseError(error)) {
    const known = DATABASE_ERRORS[error.code];
    message = known?.message || 'Something went wrong. Please try again.';
    status = known?.status || status;
  }
  
  logger.error('API Error:', { 
    message: loggedMessage, 
    status, 
    error: error instanceof Error ? error.stack : error 
  });
  
  return NextResponse.json(
    { error: message },
    { status }
  );
}

/**
 * Create a validation error response (400)
 * @param {string} message - Error message
 * @returns {NextResponse}
 */
export function validationError(message) {
  return errorResponse({ message }, 400);
}

/**
 * Create an unauthorized error response (401)
 * @param {string} message - Error message (default: 'Unauthorized')
 * @returns {NextResponse}
 */
export function unauthorizedError(message = 'Unauthorized') {
  return errorResponse({ message }, 401);
}

/**
 * Create a forbidden error response (403)
 * @param {string} message - Error message (default: 'Forbidden')
 * @returns {NextResponse}
 */
export function forbiddenError(message = 'Forbidden') {
  return errorResponse({ message }, 403);
}

/**
 * Create a not found error response (404)
 * @param {string} message - Error message (default: 'Resource not found')
 * @returns {NextResponse}
 */
export function notFoundError(message = 'Resource not found') {
  return errorResponse({ message }, 404);
}

/**
 * Create a conflict error response (409)
 * @param {string} message - Error message
 * @returns {NextResponse}
 */
export function conflictError(message) {
  return errorResponse({ message }, 409);
}

/**
 * Create a rate limit error response (429)
 * @param {string} message - Error message (default: 'Too many requests')
 * @param {Object} headers - Optional rate limit headers to include (should contain X-RateLimit-Reset)
 * @returns {NextResponse}
 */
export function rateLimitError(message = 'Too many requests', headers = {}) {
  const response = NextResponse.json(
    { error: message },
    { status: 429 }
  );
  
  // Add rate limit headers
  Object.entries(headers).forEach(([key, value]) => {
    response.headers.set(key, value);
  });
  
  // Calculate Retry-After from reset timestamp if available, otherwise default to 60 seconds
  if (!response.headers.has('Retry-After')) {
    const resetTimestamp = headers['X-RateLimit-Reset'];
    if (resetTimestamp) {
      // Reset timestamp is in milliseconds, calculate seconds until reset
      const now = Date.now();
      const resetTime = parseInt(resetTimestamp, 10);
      const retryAfterSeconds = Math.max(1, Math.ceil((resetTime - now) / 1000));
      response.headers.set('Retry-After', retryAfterSeconds.toString());
    } else {
      // Fallback to 60 seconds if no reset timestamp available
      response.headers.set('Retry-After', '60');
    }
  }
  
  return response;
}

/**
 * Handle API errors and return appropriate response
 * @param {Error} error - Error object
 * @param {string} context - Context/operation description
 * @returns {NextResponse}
 */
export function handleApiError(error, context = 'API operation') {
  logger.error(`${context} failed:`, error);

  // Handle Supabase errors
  if (error.code === 'PGRST116') {
    return notFoundError('Resource not found');
  }
  
  if (error.code === '23505') {
    return conflictError('Resource already exists');
  }

  if (error.code === '42501') {
    return forbiddenError('Insufficient permissions');
  }

  // Handle authentication errors
  if (error.message?.includes('JWT') || error.message?.includes('auth')) {
    return unauthorizedError('Authentication required');
  }

  // Handle validation errors
  if (error.message?.includes('validation') || error.message?.includes('invalid')) {
    return validationError(error.message);
  }

  // Default error response
  return errorResponse(error, error.status || 500);
}
