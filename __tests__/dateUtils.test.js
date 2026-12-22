/**
 * @jest-environment jsdom
 */

import {
  formatDate,
  formatDateTime,
  calculateDaysBetween,
  getTimeAgo,
  formatMessageDate,
} from '@/lib/utils/dateUtils';

describe('Date Utilities', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('formatDate', () => {
    it('should return N/A for null or undefined', () => {
      expect(formatDate(null)).toBe('N/A');
      expect(formatDate(undefined)).toBe('N/A');
    });

    it('should return Invalid Date for invalid date strings', () => {
      expect(formatDate('not-a-date')).toBe('Invalid Date');
      expect(formatDate('2026-99-99')).toBe('Invalid Date');
    });

    it('should format dates with short format by default', () => {
      const result = formatDate('2026-01-15');
      expect(result).toMatch(/Jan.*15.*2026/);
    });

    it('should format dates with long format', () => {
      const result = formatDate('2026-01-15', 'long');
      expect(result).toMatch(/January.*15.*2026/);
      expect(result).toMatch(/day/); // Should include weekday
    });

    it('should format dates with medium format', () => {
      const result = formatDate('2026-01-15', 'medium');
      expect(result).toMatch(/January.*15.*2026/);
    });

    it('should reject invalid month values', () => {
      expect(formatDate('2026-13-01')).toBe('Invalid Date');
      expect(formatDate('2026-00-01')).toBe('Invalid Date');
    });

    it('should reject invalid day values', () => {
      expect(formatDate('2026-02-30')).toBe('Invalid Date');
      expect(formatDate('2026-01-32')).toBe('Invalid Date');
    });

    it('should handle leap years correctly', () => {
      // 2024 is a leap year, Feb 29 should be valid
      expect(formatDate('2024-02-29')).not.toBe('Invalid Date');
      
      // 2026 is not a leap year, Feb 29 should be invalid
      expect(formatDate('2026-02-29')).toBe('Invalid Date');
    });
  });

  describe('formatDateTime', () => {
    it('should return N/A for null or undefined', () => {
      expect(formatDateTime(null)).toBe('N/A');
      expect(formatDateTime(undefined)).toBe('N/A');
    });

    it('should return Invalid Date for invalid dates', () => {
      expect(formatDateTime('invalid')).toBe('Invalid Date');
    });

    it('should format date with time', () => {
      const result = formatDateTime('2026-01-15T10:30:00');
      expect(result).toMatch(/Jan.*15.*2026/);
      expect(result).toMatch(/\d{1,2}:\d{2}/); // Should include time
    });
  });

  describe('calculateDaysBetween', () => {
    it('should return 0 for null or undefined dates', () => {
      expect(calculateDaysBetween(null, '2026-01-15')).toBe(0);
      expect(calculateDaysBetween('2026-01-15', null)).toBe(0);
    });

    it('should return 0 for invalid dates', () => {
      expect(calculateDaysBetween('invalid', '2026-01-15')).toBe(0);
      expect(calculateDaysBetween('2026-01-15', 'invalid')).toBe(0);
    });

    it('should calculate days between dates correctly', () => {
      expect(calculateDaysBetween('2026-01-01', '2026-01-01')).toBe(0);
      expect(calculateDaysBetween('2026-01-01', '2026-01-02')).toBe(1);
      expect(calculateDaysBetween('2026-01-01', '2026-01-08')).toBe(7);
      expect(calculateDaysBetween('2026-01-01', '2026-01-31')).toBe(30);
    });

    it('should handle negative differences (earlier end date)', () => {
      expect(calculateDaysBetween('2026-01-15', '2026-01-10')).toBe(-5);
    });

    it('should count calendar days, not 24-hour periods', () => {
      // Same day, different times should return 0 days
      const start = new Date(2026, 0, 15, 9, 0); // Jan 15, 9 AM
      const end = new Date(2026, 0, 15, 23, 0); // Jan 15, 11 PM
      expect(calculateDaysBetween(start, end)).toBe(0);
    });

    it('should count midnight crossings', () => {
      // Just before and after midnight should count as 1 day
      const start = new Date(2026, 0, 15, 23, 0); // Jan 15, 11 PM
      const end = new Date(2026, 0, 16, 1, 0); // Jan 16, 1 AM
      expect(calculateDaysBetween(start, end)).toBe(1);
    });
  });

  describe('getTimeAgo', () => {
    it('should return Unknown for null or undefined', () => {
      expect(getTimeAgo(null)).toBe('Unknown');
      expect(getTimeAgo(undefined)).toBe('Unknown');
    });

    it('should return Today for today', () => {
      const now = new Date(2026, 0, 15, 10, 30);
      jest.setSystemTime(now);
      
      expect(getTimeAgo('2026-01-15')).toBe('Today');
    });

    it('should return Yesterday for yesterday', () => {
      const now = new Date(2026, 0, 15, 10, 30);
      jest.setSystemTime(now);
      
      expect(getTimeAgo('2026-01-14')).toBe('Yesterday');
    });

    it('should return N days ago for recent days', () => {
      const now = new Date(2026, 0, 15, 10, 30);
      jest.setSystemTime(now);
      
      expect(getTimeAgo('2026-01-13')).toBe('2 days ago');
      expect(getTimeAgo('2026-01-10')).toBe('5 days ago');
    });

    it('should return N weeks ago for weeks', () => {
      const now = new Date(2026, 0, 15, 10, 30);
      jest.setSystemTime(now);
      
      expect(getTimeAgo('2026-01-08')).toBe('1 week ago');
      expect(getTimeAgo('2026-01-01')).toBe('2 weeks ago');
    });

    it('should return N months ago for months', () => {
      const now = new Date(2026, 0, 15, 10, 30);
      jest.setSystemTime(now);
      
      expect(getTimeAgo('2025-12-15')).toBe('1 month ago');
      expect(getTimeAgo('2025-11-15')).toBe('2 months ago');
    });

    it('should return N years ago for years', () => {
      const now = new Date(2026, 0, 15, 10, 30);
      jest.setSystemTime(now);
      
      expect(getTimeAgo('2025-01-15')).toBe('1 year ago');
      expect(getTimeAgo('2024-01-15')).toBe('2 years ago');
    });
  });

  describe('formatMessageDate', () => {
    it('should return empty string for null or undefined', () => {
      expect(formatMessageDate(null)).toBe('');
      expect(formatMessageDate(undefined)).toBe('');
    });

    it('should return time for recent messages (< 24 hours)', () => {
      const now = new Date(2026, 0, 15, 14, 30);
      jest.setSystemTime(now);
      
      const recent = new Date(2026, 0, 15, 10, 15);
      const result = formatMessageDate(recent);
      expect(result).toMatch(/\d{1,2}:\d{2}/); // Should be a time
    });

    it('should return weekday for messages within a week', () => {
      const now = new Date(2026, 0, 15, 14, 30);
      jest.setSystemTime(now);
      
      const lastWeek = new Date(2026, 0, 13, 10, 15);
      const result = formatMessageDate(lastWeek);
      expect(result).toMatch(/(Mon|Tue|Wed|Thu|Fri|Sat|Sun)/);
    });

    it('should return date for older messages', () => {
      const now = new Date(2026, 0, 15, 14, 30);
      jest.setSystemTime(now);
      
      const older = new Date(2025, 11, 15); // Dec 15, 2025
      const result = formatMessageDate(older);
      expect(result).toMatch(/Dec.*15/);
    });
  });
});
