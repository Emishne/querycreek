/**
 * @jest-environment jsdom
 */

import {
  getCookieConsent,
  hasConsented,
  acceptCookies,
  clearCookieConsent,
  getConsentTimestamp,
  getConsentVersion,
} from '@/lib/cookies';

// Mock the logger to avoid console output during tests
jest.mock('@/lib/logger', () => ({
  warn: jest.fn(),
  error: jest.fn(),
  info: jest.fn(),
}));

describe('Cookie Consent Utilities', () => {
  beforeEach(() => {
    // Clear localStorage before each test
    localStorage.clear();
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('getCookieConsent', () => {
    it('should return null when no consent is stored', () => {
      const consent = getCookieConsent();
      expect(consent).toBeNull();
    });

    it('should return consent object when valid consent is stored', () => {
      const mockConsent = {
        acknowledged: true,
        timestamp: new Date().toISOString(),
        version: '1.0',
      };
      localStorage.setItem('querycreek_cookie_consent', JSON.stringify(mockConsent));

      const consent = getCookieConsent();
      expect(consent).toEqual(mockConsent);
    });

    it('should return null when consent version does not match', () => {
      const oldConsent = {
        acknowledged: true,
        timestamp: new Date().toISOString(),
        version: '0.9', // Old version
      };
      localStorage.setItem('querycreek_cookie_consent', JSON.stringify(oldConsent));

      const consent = getCookieConsent();
      expect(consent).toBeNull();
    });

    it('should return null when consent has expired (365+ days)', () => {
      const expiredDate = new Date();
      expiredDate.setDate(expiredDate.getDate() - 366); // 366 days ago

      const expiredConsent = {
        acknowledged: true,
        timestamp: expiredDate.toISOString(),
        version: '1.0',
      };
      localStorage.setItem('querycreek_cookie_consent', JSON.stringify(expiredConsent));

      const consent = getCookieConsent();
      expect(consent).toBeNull();
    });

    it('should return consent when not yet expired', () => {
      const recentDate = new Date();
      recentDate.setDate(recentDate.getDate() - 100); // 100 days ago

      const validConsent = {
        acknowledged: true,
        timestamp: recentDate.toISOString(),
        version: '1.0',
      };
      localStorage.setItem('querycreek_cookie_consent', JSON.stringify(validConsent));

      const consent = getCookieConsent();
      expect(consent).not.toBeNull();
      expect(consent.acknowledged).toBe(true);
    });

    it('should handle invalid JSON gracefully', () => {
      const logger = require('@/lib/logger');
      localStorage.setItem('querycreek_cookie_consent', 'invalid-json');

      const consent = getCookieConsent();
      expect(consent).toBeNull();
      expect(logger.error).toHaveBeenCalled();
    });
  });

  describe('hasConsented', () => {
    it('should return false when no consent is stored', () => {
      expect(hasConsented()).toBe(false);
    });

    it('should return true when valid consent is stored', () => {
      acceptCookies();
      expect(hasConsented()).toBe(true);
    });
  });

  describe('acceptCookies', () => {
    it('should store consent with acknowledged true', () => {
      acceptCookies();

      const stored = JSON.parse(localStorage.getItem('querycreek_cookie_consent'));
      expect(stored.acknowledged).toBe(true);
    });

    it('should store timestamp', () => {
      const now = new Date('2026-01-08T12:00:00Z');
      jest.setSystemTime(now);

      acceptCookies();

      const stored = JSON.parse(localStorage.getItem('querycreek_cookie_consent'));
      expect(stored.timestamp).toBe(now.toISOString());
    });

    it('should store version', () => {
      acceptCookies();

      const stored = JSON.parse(localStorage.getItem('querycreek_cookie_consent'));
      expect(stored.version).toBe('1.0');
    });

    it('should return true on success', () => {
      const result = acceptCookies();
      expect(result).toBe(true);
    });
  });

  describe('clearCookieConsent', () => {
    it('should remove consent from localStorage', () => {
      acceptCookies();
      expect(hasConsented()).toBe(true);

      clearCookieConsent();
      expect(hasConsented()).toBe(false);
    });

    it('should return true on success', () => {
      acceptCookies();
      const result = clearCookieConsent();
      expect(result).toBe(true);
    });
  });

  describe('getConsentTimestamp', () => {
    it('should return null when no consent is stored', () => {
      expect(getConsentTimestamp()).toBeNull();
    });

    it('should return timestamp when consent is stored', () => {
      const now = new Date('2026-01-08T12:00:00Z');
      jest.setSystemTime(now);

      acceptCookies();

      expect(getConsentTimestamp()).toBe(now.toISOString());
    });
  });

  describe('getConsentVersion', () => {
    it('should return current consent version', () => {
      expect(getConsentVersion()).toBe('1.0');
    });
  });
});
