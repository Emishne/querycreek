/**
 * @jest-environment node
 */

import { getClientIP, checkRateLimit, applyRateLimit } from '@/lib/rateLimit';

// Mock the logger to avoid console output during tests
jest.mock('@/lib/logger', () => ({
  warn: jest.fn(),
  error: jest.fn(),
  info: jest.fn(),
}));

describe('Rate Limiting Utility', () => {
  describe('getClientIP', () => {
    it('should extract IP from x-forwarded-for header (single IP)', () => {
      const mockRequest = {
        headers: {
          get: jest.fn((header) => {
            if (header === 'x-forwarded-for') return '192.168.1.1';
            return null;
          }),
        },
      };

      const ip = getClientIP(mockRequest);
      expect(ip).toBe('192.168.1.1');
    });

    it('should extract first IP from x-forwarded-for header (multiple IPs)', () => {
      const mockRequest = {
        headers: {
          get: jest.fn((header) => {
            if (header === 'x-forwarded-for') return '192.168.1.1, 10.0.0.1, 172.16.0.1';
            return null;
          }),
        },
      };

      const ip = getClientIP(mockRequest);
      expect(ip).toBe('192.168.1.1');
    });

    it('should handle whitespace in x-forwarded-for header', () => {
      const mockRequest = {
        headers: {
          get: jest.fn((header) => {
            if (header === 'x-forwarded-for') return '  192.168.1.1  , 10.0.0.1';
            return null;
          }),
        },
      };

      const ip = getClientIP(mockRequest);
      expect(ip).toBe('192.168.1.1');
    });

    it('should fallback to x-real-ip when x-forwarded-for is not present', () => {
      const mockRequest = {
        headers: {
          get: jest.fn((header) => {
            if (header === 'x-real-ip') return '10.0.0.1';
            return null;
          }),
        },
      };

      const ip = getClientIP(mockRequest);
      expect(ip).toBe('10.0.0.1');
    });

    it('should return localhost fallback when no headers are present', () => {
      const mockRequest = {
        headers: {
          get: jest.fn(() => null),
        },
      };

      const ip = getClientIP(mockRequest);
      expect(ip).toBe('127.0.0.1');
    });

    it('should prefer x-forwarded-for over x-real-ip', () => {
      const mockRequest = {
        headers: {
          get: jest.fn((header) => {
            if (header === 'x-forwarded-for') return '192.168.1.1';
            if (header === 'x-real-ip') return '10.0.0.1';
            return null;
          }),
        },
      };

      const ip = getClientIP(mockRequest);
      expect(ip).toBe('192.168.1.1');
    });
  });

  describe('checkRateLimit', () => {
    it('should return null when limiter is null (rate limiting disabled)', async () => {
      const result = await checkRateLimit(null, '192.168.1.1');
      expect(result).toBeNull();
    });

    it('should return rate limit result when limiter is configured', async () => {
      const mockLimiter = {
        limit: jest.fn().mockResolvedValue({
          success: true,
          limit: 5,
          remaining: 4,
          reset: Date.now() + 60000,
        }),
      };

      const result = await checkRateLimit(mockLimiter, '192.168.1.1');
      
      expect(result).not.toBeNull();
      expect(result.success).toBe(true);
      expect(result.limit).toBe(5);
      expect(result.remaining).toBe(4);
      expect(mockLimiter.limit).toHaveBeenCalledWith('192.168.1.1');
    });

    it('should return blocked result when rate limit exceeded', async () => {
      const mockLimiter = {
        limit: jest.fn().mockResolvedValue({
          success: false,
          limit: 5,
          remaining: 0,
          reset: Date.now() + 60000,
        }),
      };

      const result = await checkRateLimit(mockLimiter, '192.168.1.1');
      
      expect(result).not.toBeNull();
      expect(result.success).toBe(false);
      expect(result.remaining).toBe(0);
    });

    it('should return null and log error when Redis fails', async () => {
      const logger = require('@/lib/logger');
      const mockLimiter = {
        limit: jest.fn().mockRejectedValue(new Error('Redis connection failed')),
      };

      const result = await checkRateLimit(mockLimiter, '192.168.1.1');
      
      expect(result).toBeNull();
      expect(logger.error).toHaveBeenCalled();
    });
  });

  describe('applyRateLimit', () => {
    it('should return blocked=false when rate limiting is disabled', async () => {
      const mockRequest = {
        headers: {
          get: jest.fn(() => '192.168.1.1'),
        },
      };

      const result = await applyRateLimit(null, mockRequest);
      
      expect(result.blocked).toBe(false);
      expect(result.headers).toEqual({});
    });

    it('should return blocked=false with headers when request is allowed', async () => {
      const mockLimiter = {
        limit: jest.fn().mockResolvedValue({
          success: true,
          limit: 5,
          remaining: 4,
          reset: 1234567890,
        }),
      };

      const mockRequest = {
        headers: {
          get: jest.fn((header) => {
            if (header === 'x-forwarded-for') return '192.168.1.1';
            return null;
          }),
        },
      };

      const result = await applyRateLimit(mockLimiter, mockRequest);
      
      expect(result.blocked).toBe(false);
      expect(result.headers).toEqual({
        'X-RateLimit-Limit': '5',
        'X-RateLimit-Remaining': '4',
        'X-RateLimit-Reset': '1234567890',
      });
    });

    it('should return blocked=true with headers when rate limit exceeded', async () => {
      const mockLimiter = {
        limit: jest.fn().mockResolvedValue({
          success: false,
          limit: 5,
          remaining: 0,
          reset: 1234567890,
        }),
      };

      const mockRequest = {
        headers: {
          get: jest.fn((header) => {
            if (header === 'x-forwarded-for') return '192.168.1.1';
            return null;
          }),
        },
      };

      const result = await applyRateLimit(mockLimiter, mockRequest);
      
      expect(result.blocked).toBe(true);
      expect(result.headers).toEqual({
        'X-RateLimit-Limit': '5',
        'X-RateLimit-Remaining': '0',
        'X-RateLimit-Reset': '1234567890',
      });
    });

    it('should use correct IP from request headers', async () => {
      const mockLimiter = {
        limit: jest.fn().mockResolvedValue({
          success: true,
          limit: 5,
          remaining: 4,
          reset: 1234567890,
        }),
      };

      const mockRequest = {
        headers: {
          get: jest.fn((header) => {
            if (header === 'x-forwarded-for') return '203.0.113.50';
            return null;
          }),
        },
      };

      await applyRateLimit(mockLimiter, mockRequest);
      
      expect(mockLimiter.limit).toHaveBeenCalledWith('203.0.113.50');
    });
  });
});

describe('Rate Limit Headers', () => {
  it('should include standard rate limit header names', async () => {
    const mockLimiter = {
      limit: jest.fn().mockResolvedValue({
        success: true,
        limit: 10,
        remaining: 9,
        reset: Date.now() + 60000,
      }),
    };

    const mockRequest = {
      headers: {
        get: jest.fn(() => '192.168.1.1'),
      },
    };

    const result = await applyRateLimit(mockLimiter, mockRequest);
    
    expect(result.headers).toHaveProperty('X-RateLimit-Limit');
    expect(result.headers).toHaveProperty('X-RateLimit-Remaining');
    expect(result.headers).toHaveProperty('X-RateLimit-Reset');
  });

  it('should convert header values to strings', async () => {
    const mockLimiter = {
      limit: jest.fn().mockResolvedValue({
        success: true,
        limit: 10,
        remaining: 9,
        reset: 1234567890,
      }),
    };

    const mockRequest = {
      headers: {
        get: jest.fn(() => '192.168.1.1'),
      },
    };

    const result = await applyRateLimit(mockLimiter, mockRequest);
    
    expect(typeof result.headers['X-RateLimit-Limit']).toBe('string');
    expect(typeof result.headers['X-RateLimit-Remaining']).toBe('string');
    expect(typeof result.headers['X-RateLimit-Reset']).toBe('string');
  });
});
