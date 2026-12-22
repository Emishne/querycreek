'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { hasConsented, acceptCookies } from '@/lib/cookies';
import { Cookie, X } from 'lucide-react';

/**
 * Cookie Consent Banner Component
 * 
 * Displays a minimal cookie notice bar at the bottom of the screen.
 * Informs users that essential cookies are used for authentication.
 * Uses localStorage to persist acknowledgment.
 */
export default function CookieConsent() {
  const [showBanner, setShowBanner] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);

  useEffect(() => {
    // Check if user has already acknowledged cookies
    // Small delay to prevent flash on initial load
    const timer = setTimeout(() => {
      if (!hasConsented()) {
        setShowBanner(true);
        // Trigger animation after banner is shown
        requestAnimationFrame(() => {
          setIsAnimating(true);
        });
      }
    }, 500);

    return () => clearTimeout(timer);
  }, []);

  const handleAccept = () => {
    acceptCookies();
    closeBanner();
  };

  const closeBanner = () => {
    setIsAnimating(false);
    // Wait for animation to complete before hiding
    setTimeout(() => {
      setShowBanner(false);
    }, 300);
  };

  if (!showBanner) return null;

  return (
    <div 
      className={`fixed bottom-0 left-0 right-0 z-50 bg-card border-t border-t-gold shadow-lg transition-all duration-300 ease-out ${
        isAnimating ? 'translate-y-0 opacity-100' : 'translate-y-full opacity-0'
      }`}
      role="dialog"
      aria-labelledby="cookie-consent-title"
      aria-describedby="cookie-consent-description"
    >
      <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
        {/* Icon and Text */}
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <Cookie className="h-4 w-4 text-gold shrink-0" />
          <p 
            id="cookie-consent-description" 
            className="text-sm text-muted-foreground truncate"
          >
            <span id="cookie-consent-title" className="sr-only">Cookie Notice: </span>
            We use essential cookies for site functionality.{' '}
            <Link 
              href="/privacy-policy" 
              className="text-primary hover:text-primary/80 underline underline-offset-2"
            >
              Learn more
            </Link>
          </p>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <Button
            size="sm"
            onClick={handleAccept}
            className="bg-gold text-gold-foreground hover:bg-gold/90 h-7 px-3 text-xs"
          >
            Got it
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={handleAccept}
            className="h-7 w-7"
            aria-label="Close cookie notice"
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
