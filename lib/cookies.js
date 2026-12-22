/**
 * Cookie Consent Management Utilities
 * 
 * Manages user cookie consent acknowledgment using localStorage.
 * GDPR compliant - stores consent status, timestamp, and policy version.
 * 
 * Note: QueryCreek only uses essential cookies (authentication).
 * This banner is informational to comply with cookie disclosure requirements.
 */

import logger from '@/lib/logger';

const CONSENT_KEY = 'querycreek_cookie_consent';
const CONSENT_VERSION = '1.0'; // Increment when privacy policy changes significantly
const CONSENT_DURATION_DAYS = 365;

/**
 * Cookie consent object
 * @typedef {Object} CookieConsent
 * @property {boolean} acknowledged - User has acknowledged cookie usage
 * @property {string} timestamp - ISO timestamp of when consent was given
 * @property {string} version - Version of the privacy policy consented to
 */

/**
 * Check if we're running in a browser environment
 * @returns {boolean}
 */
function isBrowser() {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

/**
 * Get the current cookie consent status
 * @returns {CookieConsent|null} The consent object or null if not set
 */
export function getCookieConsent() {
  if (!isBrowser()) return null;
  
  try {
    const stored = localStorage.getItem(CONSENT_KEY);
    if (!stored) return null;
    
    const consent = JSON.parse(stored);
    
    // Check if consent is for current policy version
    if (consent.version !== CONSENT_VERSION) {
      // Policy has changed, user needs to re-acknowledge
      return null;
    }
    
    // Check if consent has expired
    const consentDate = new Date(consent.timestamp);
    const expiryDate = new Date(consentDate.getTime() + CONSENT_DURATION_DAYS * 24 * 60 * 60 * 1000);
    if (new Date() > expiryDate) {
      // Consent has expired
      clearCookieConsent();
      return null;
    }
    
    return consent;
  } catch (error) {
    logger.error('Error reading cookie consent:', error);
    return null;
  }
}

/**
 * Check if user has acknowledged cookie usage
 * @returns {boolean}
 */
export function hasConsented() {
  return getCookieConsent() !== null;
}

/**
 * Save cookie consent acknowledgment
 * @returns {boolean} Success status
 */
export function acceptCookies() {
  if (!isBrowser()) return false;
  
  try {
    const consent = {
      acknowledged: true,
      timestamp: new Date().toISOString(),
      version: CONSENT_VERSION,
    };
    
    localStorage.setItem(CONSENT_KEY, JSON.stringify(consent));
    return true;
  } catch (error) {
    logger.error('Error saving cookie consent:', error);
    return false;
  }
}

/**
 * Clear cookie consent (user will see banner again)
 * @returns {boolean} Success status
 */
export function clearCookieConsent() {
  if (!isBrowser()) return false;
  
  try {
    localStorage.removeItem(CONSENT_KEY);
    return true;
  } catch (error) {
    logger.error('Error clearing cookie consent:', error);
    return false;
  }
}

/**
 * Get the timestamp of when consent was given
 * @returns {string|null} ISO timestamp or null
 */
export function getConsentTimestamp() {
  const consent = getCookieConsent();
  return consent?.timestamp ?? null;
}

/**
 * Get the current consent version
 * @returns {string}
 */
export function getConsentVersion() {
  return CONSENT_VERSION;
}
