import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';
import logger from '@/lib/logger';

/**
 * Rate limiting utility using Upstash Redis
 * 
 * This module provides rate limiting for API endpoints to prevent:
 * - Brute force attacks on authentication
 * - Spam on contact forms
 * - API abuse
 * 
 * @see https://upstash.com/docs/redis/sdks/ratelimit-ts/overview
 */

// Initialize Redis client (lazy initialization)
let redis = null;

/**
 * Get or create Redis client instance
 * @returns {Redis|null} Redis client or null if not configured
 */
function getRedisClient() {
  if (redis) return redis;
  
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  
  if (!url || !token) {
    logger.warn('Rate limiting disabled: UPSTASH_REDIS_REST_URL or UPSTASH_REDIS_REST_TOKEN not configured');
    return null;
  }
  
  redis = new Redis({ url, token });
  return redis;
}

/**
 * Create a rate limiter with the specified configuration
 * @param {Object} options - Rate limiter options
 * @param {number} options.requests - Number of requests allowed
 * @param {string} options.window - Time window (e.g., '1 m', '1 h', '1 d')
 * @param {string} options.prefix - Redis key prefix for this limiter
 * @returns {Ratelimit|null} Rate limiter instance or null if Redis not configured
 */
function createRateLimiter({ requests, window, prefix }) {
  const client = getRedisClient();
  if (!client) return null;
  
  return new Ratelimit({
    redis: client,
    limiter: Ratelimit.slidingWindow(requests, window),
    analytics: true,
    prefix: `ratelimit:${prefix}`,
  });
}

/**
 * Rate limiter for authentication endpoints (login, signup, reset-password)
 * Limit: 5 requests per minute per IP
 * 
 * This helps prevent:
 * - Brute force password attacks
 * - Account enumeration
 * - Signup spam
 */
export const authLimiter = createRateLimiter({
  requests: 5,
  window: '1 m',
  prefix: 'auth',
});

/**
 * Rate limiter for contact form submissions
 * Limit: 3 requests per minute per IP
 * 
 * This helps prevent:
 * - Contact form spam
 * - Database flooding
 */
export const contactLimiter = createRateLimiter({
  requests: 3,
  window: '1 m',
  prefix: 'contact',
});

/**
 * Rate limiter for general API endpoints (optional, stricter)
 * Limit: 60 requests per minute per IP
 * 
 * Can be applied to endpoints that need protection but are used more frequently
 */
export const generalLimiter = createRateLimiter({
  requests: 60,
  window: '1 m',
  prefix: 'general',
});

/**
 * Rate limiter for data export endpoint (GDPR compliance)
 * Limit: 1 request per hour per user
 * 
 * This prevents:
 * - Automated scraping via export
 * - Resource exhaustion attacks
 */
export const dataExportLimiter = createRateLimiter({
  requests: 1,
  window: '1 h',
  prefix: 'data-export',
});

/**
 * Rate limiter for account deletion endpoint
 * Limit: 3 requests per hour per user
 * 
 * This prevents:
 * - Automated deletion attacks
 * - Abuse of the deletion endpoint
 * While allowing retries for users who encounter errors
 */
export const accountDeletionLimiter = createRateLimiter({
  requests: 3,
  window: '1 h',
  prefix: 'account-deletion',
});

/**
 * Extract client IP address from request headers
 * 
 * Vercel provides the client IP in several headers:
 * 1. x-forwarded-for - Standard proxy header (may contain multiple IPs)
 * 2. x-real-ip - Single IP header
 * 
 * @param {Request} request - The incoming request object
 * @returns {string} Client IP address or fallback
 */
export function getClientIP(request) {
  // x-forwarded-for may contain multiple IPs: "client, proxy1, proxy2"
  const forwardedFor = request.headers.get('x-forwarded-for');
  if (forwardedFor) {
    // Get the first IP (original client)
    return forwardedFor.split(',')[0].trim();
  }
  
  // Fallback to x-real-ip
  const realIP = request.headers.get('x-real-ip');
  if (realIP) {
    return realIP;
  }
  
  // Local development fallback
  return '127.0.0.1';
}

/**
 * Check rate limit for a request
 * 
 * @param {Ratelimit|null} limiter - The rate limiter to use
 * @param {string} identifier - Unique identifier (usually IP address)
 * @returns {Promise<{success: boolean, limit: number, remaining: number, reset: number}|null>}
 *          Rate limit result or null if rate limiting is disabled
 */
export async function checkRateLimit(limiter, identifier) {
  if (!limiter) {
    // Rate limiting not configured, allow request
    return null;
  }
  
  try {
    const result = await limiter.limit(identifier);
    
    if (!result.success) {
      logger.warn('Rate limit exceeded', {
        identifier,
        limit: result.limit,
        remaining: result.remaining,
      });
    }
    
    return result;
  } catch (error) {
    // If rate limiting fails, log error but allow request
    // This prevents rate limiting service issues from blocking all traffic
    logger.error('Rate limit check failed:', error);
    return null;
  }
}

/**
 * Apply rate limiting to a request
 * Returns response headers and whether the request should be blocked
 * 
 * @param {Ratelimit|null} limiter - The rate limiter to use
 * @param {Request} request - The incoming request
 * @returns {Promise<{blocked: boolean, headers: Object}>}
 */
export async function applyRateLimit(limiter, request) {
  const ip = getClientIP(request);
  const result = await checkRateLimit(limiter, ip);
  
  // If rate limiting is disabled or failed, allow request
  if (!result) {
    return { blocked: false, headers: {} };
  }
  
  // Standard rate limit headers
  const headers = {
    'X-RateLimit-Limit': result.limit.toString(),
    'X-RateLimit-Remaining': result.remaining.toString(),
    'X-RateLimit-Reset': result.reset.toString(),
  };
  
  return {
    blocked: !result.success,
    headers,
  };
}
