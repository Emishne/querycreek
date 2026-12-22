'use client';

import Link from 'next/link';
import { Container } from '@/components/ui';
import { clearCookieConsent } from '@/lib/cookies';
import { useAuth } from '@/app/hooks/useAuth';

export default function Footer() {
  const { isAdmin } = useAuth();
  const handleCookieSettings = (e) => {
    e.preventDefault();
    // Clear consent to show the cookie banner again
    clearCookieConsent();
    // Force page reload to show the banner
    window.location.reload();
  };

  return (
    <footer className="bg-card border-t mt-auto">
      <Container className="py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand Section */}
          <div className="col-span-1 md:col-span-2">
            <h3 className="text-xl font-bold text-primary mb-4">QueryCreek</h3>
            <p className="text-primary/80 text-sm font-medium mb-2">
              Knowledge. Connect. Publish.
            </p>
            <p className="text-muted-foreground mb-4 max-w-md">
              The platform for writers to share query letters, learn from successful submissions, 
              and connect with literary agents.
            </p>
            <div className="flex space-x-4">
              <a href="/contact" className="text-muted-foreground hover:text-primary transition-colors">
                Contact Us
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-lg font-semibold mb-4">Quick Links</h4>
            <ul className="space-y-2">
              <li>
                <Link href="/" className="text-muted-foreground hover:text-primary transition-colors">
                  Dashboard
                </Link>
              </li>
              <li>
                <Link href="/search" className="text-muted-foreground hover:text-primary transition-colors">
                  Browse Letters
                </Link>
              </li>
              <li>
                <Link href="/submit" className="text-muted-foreground hover:text-primary transition-colors">
                  Share Query
                </Link>
              </li>
              <li>
                <Link href="/watchlist" className="text-muted-foreground hover:text-primary transition-colors">
                  My Watchlist
                </Link>
              </li>
              {isAdmin && (
                <li>
                  <Link href="/admin/contact-messages" className="text-muted-foreground hover:text-primary transition-colors">
                    Admin Dashboard
                  </Link>
                </li>
              )}
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h4 className="text-lg font-semibold mb-4">Legal</h4>
            <ul className="space-y-2">
              <li>
                <Link href="/privacy-policy" className="text-muted-foreground hover:text-primary transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms-and-conditions" className="text-muted-foreground hover:text-primary transition-colors">
                  Terms & Conditions
                </Link>
              </li>
              <li>
                <button
                  onClick={handleCookieSettings}
                  className="text-muted-foreground hover:text-primary transition-colors text-left"
                >
                  Cookie Settings
                </button>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Section */}
        <div className="border-t border-border mt-8 pt-8">
          <div className="flex flex-col md:flex-row justify-center items-center">
            <p className="text-muted-foreground text-sm">
              © 2026 QueryCreek. All rights reserved.
            </p>
          </div>
        </div>
      </Container>
    </footer>
  );
}
