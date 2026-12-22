'use client';

import Link from 'next/link';
import { useAuth } from '../hooks/useAuth';
import NavBar from '../components/Navigation/NavBar';
import Footer from '../components/Footer';
import { Container, Card, CardContent } from '@/components/ui';

export default function PrivacyPolicyPage() {
  const { user, unreadCount } = useAuth();

  return (
    <div className="min-h-screen bg-background">
      <NavBar user={user} unreadCount={unreadCount} />

      {/* Main Content */}
      <Container size="md" className="py-12">
        <Card>
          <CardContent className="p-8">
            <h1 className="text-3xl font-bold text-foreground mb-8">Privacy Policy</h1>
            
            <div className="prose prose-lg max-w-none dark:prose-invert">
              <p className="text-muted-foreground mb-6">
                <strong>Last updated:</strong> January 8, 2026
              </p>

              <section className="mb-8">
                <h2 className="text-2xl font-semibold text-foreground mb-4">1. Information We Collect</h2>
                <p className="text-muted-foreground mb-4">
                  We collect information you provide directly to us, such as when you create an account, 
                  submit query letters, or contact us for support.
                </p>
                <ul className="list-disc list-inside text-muted-foreground mb-4 space-y-1">
                  <li>Account information (email address, username)</li>
                  <li>Query letter submissions and related metadata</li>
                  <li>Communication data when you contact us</li>
                  <li>Usage data and analytics</li>
                </ul>
              </section>

              <section className="mb-8">
                <h2 className="text-2xl font-semibold text-foreground mb-4">2. How We Use Your Information</h2>
                <p className="text-muted-foreground mb-4">
                  We use the information we collect to:
                </p>
                <ul className="list-disc list-inside text-muted-foreground mb-4 space-y-1">
                  <li>Provide, maintain, and improve our services</li>
                  <li>Process and display your query letter submissions</li>
                  <li>Communicate with you about your account and our services</li>
                  <li>Respond to your comments and questions</li>
                  <li>Monitor and analyze usage patterns</li>
                </ul>
              </section>

              <section className="mb-8">
                <h2 className="text-2xl font-semibold text-foreground mb-4">3. Information Sharing</h2>
                <p className="text-muted-foreground mb-4">
                  We do not sell, trade, or otherwise transfer your personal information to third parties 
                  without your consent, except as described in this policy.
                </p>
                
                <div className="bg-green-50 dark:bg-green-900/20 border-l-4 border-green-500 p-4 mb-4 rounded-r-lg">
                  <h3 className="text-lg font-semibold text-green-900 dark:text-green-300 mb-3">We DO NOT Share:</h3>
                  <ul className="list-disc list-inside text-green-800 dark:text-green-400 space-y-1">
                    <li>Email addresses with other users or third parties</li>
                    <li>Personal information with advertisers</li>
                    <li>Private messages or account details</li>
                    <li>Submission data with agents or publishers</li>
                  </ul>
                </div>
                
                <p className="text-muted-foreground mb-4">
                  We may share your information in the following circumstances:
                </p>
                <ul className="list-disc list-inside text-muted-foreground mb-4 space-y-1">
                  <li>With your explicit consent</li>
                  <li>To comply with legal obligations</li>
                  <li>To protect our rights and prevent fraud</li>
                  <li>With service providers who assist in our operations</li>
                </ul>
              </section>

              <section className="mb-8">
                <h2 className="text-2xl font-semibold text-foreground mb-4">4. Data Security</h2>
                <p className="text-muted-foreground mb-4">
                  We implement appropriate security measures to protect your personal information against 
                  unauthorized access, alteration, disclosure, or destruction. However, no method of 
                  transmission over the internet is 100% secure.
                </p>
              </section>

              <section className="mb-8">
                <h2 className="text-2xl font-semibold text-foreground mb-4">5. Your Rights</h2>
                <p className="text-muted-foreground mb-4">
                  You have the right to:
                </p>
                <ul className="list-disc list-inside text-muted-foreground mb-4 space-y-1">
                  <li>Access and update your personal information</li>
                  <li>Delete your account and associated data</li>
                  <li>Opt out of certain communications</li>
                  <li>Request a copy of your data</li>
                </ul>
              </section>

              <section className="mb-8">
                <h2 className="text-2xl font-semibold text-foreground mb-4">6. Cookies and Tracking</h2>
                <p className="text-muted-foreground mb-4">
                  We use cookies and similar technologies to enhance your experience, analyze usage, 
                  and provide personalized content. You can control cookie settings through your browser.
                </p>
                <p className="text-muted-foreground text-sm italic mb-4">
                  * Cookies are small text files that are placed on your device when you visit our website. 
                  They help us provide you with a better experience by remembering your preferences and 
                  analyzing how you use our platform.
                </p>
              </section>

              <section className="mb-8">
                <h2 className="text-2xl font-semibold text-foreground mb-4">7. Children&apos;s Privacy</h2>
                <p className="text-muted-foreground mb-4">
                  Our service is not intended for children under 13. We do not knowingly collect 
                  personal information from children under 13.
                </p>
              </section>

              <section className="mb-8">
                <h2 className="text-2xl font-semibold text-foreground mb-4">8. Changes to This Policy</h2>
                <p className="text-muted-foreground mb-4">
                  We may update this privacy policy from time to time. We will notify you of any 
                  changes by posting the new policy on this page and updating the &quot;Last updated&quot; date.
                </p>
              </section>

              <section className="mb-8">
                <h2 className="text-2xl font-semibold text-foreground mb-4">9. Contact Us</h2>
                <p className="text-muted-foreground mb-4">
                  If you have any questions about this privacy policy, please contact us at:
                </p>
                <p className="text-muted-foreground">
                  Email: <Link href="/contact" className="text-primary hover:text-primary/80 transition-colors">Contact Form</Link>
                </p>
              </section>
            </div>
          </CardContent>
        </Card>
      </Container>
      
      <Footer />
    </div>
  );
}
