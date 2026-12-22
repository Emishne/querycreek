'use client';

import Link from 'next/link';
import { useAuth } from '../hooks/useAuth';
import NavBar from '../components/Navigation/NavBar';
import Footer from '../components/Footer';
import { Container, Card, CardContent } from '@/components/ui';

export default function TermsAndConditionsPage() {
  const { user, unreadCount } = useAuth();

  return (
    <div className="min-h-screen bg-background">
      <NavBar user={user} unreadCount={unreadCount} />

      {/* Main Content */}
      <Container size="md" className="py-12">
        <Card>
          <CardContent className="p-8">
            <h1 className="text-3xl font-bold text-foreground mb-8">Terms and Conditions</h1>
            
            <div className="prose prose-lg max-w-none dark:prose-invert">
              <p className="text-muted-foreground mb-6">
                <strong>Last updated:</strong> January 8, 2026
              </p>

              <section className="mb-8">
                <h2 className="text-2xl font-semibold text-foreground mb-4">1. Acceptance of Terms</h2>
                <p className="text-muted-foreground mb-4">
                  By accessing and using QueryCreek, you accept and agree to be bound by the terms 
                  and provision of this agreement. If you do not agree to abide by the above, 
                  please do not use this service.
                </p>
              </section>

              <section className="mb-8">
                <h2 className="text-2xl font-semibold text-foreground mb-4">2. Description of Service</h2>
                <p className="text-muted-foreground mb-4">
                  QueryCreek is a platform that allows writers to share query letters, learn from 
                  successful submissions, and connect with literary agents. The service includes:
                </p>
                <ul className="list-disc list-inside text-muted-foreground mb-4 space-y-1">
                  <li>Query letter submission and sharing</li>
                  <li>Agent information and tracking</li>
                  <li>Community features and discussions</li>
                  <li>Educational resources and insights</li>
                </ul>
              </section>

              <section className="mb-8">
                <h2 className="text-2xl font-semibold text-foreground mb-4">3. User Accounts</h2>
                <p className="text-muted-foreground mb-4">
                  To use certain features of our service, you must create an account. You are 
                  responsible for:
                </p>
                <ul className="list-disc list-inside text-muted-foreground mb-4 space-y-1">
                  <li>Maintaining the confidentiality of your account</li>
                  <li>All activities that occur under your account</li>
                  <li>Providing accurate and current information</li>
                  <li>Notifying us of any unauthorized use</li>
                </ul>
              </section>

              <section className="mb-8">
                <h2 className="text-2xl font-semibold text-foreground mb-4">4. User Content</h2>
                <p className="text-muted-foreground mb-4">
                  You retain ownership of any content you submit to QueryCreek, including query 
                  letters and comments. By submitting content, you grant us a license to:
                </p>
                <ul className="list-disc list-inside text-muted-foreground mb-4 space-y-1">
                  <li>Display and distribute your content on our platform</li>
                  <li>Moderate and review content for compliance</li>
                  <li>Use content for platform improvement and analytics</li>
                </ul>
              </section>

              <section className="mb-8">
                <h2 className="text-2xl font-semibold text-foreground mb-4">5. Prohibited Uses</h2>
                <p className="text-muted-foreground mb-4">
                  You may not use our service:
                </p>
                <ul className="list-disc list-inside text-muted-foreground mb-4 space-y-1">
                  <li>For any unlawful purpose or to solicit others to perform unlawful acts</li>
                  <li>To violate any international, federal, provincial, or state regulations, rules, laws, or local ordinances</li>
                  <li>To infringe upon or violate our intellectual property rights or the intellectual property rights of others</li>
                  <li>To harass, abuse, insult, harm, defame, slander, disparage, intimidate, or discriminate</li>
                  <li>To submit false or misleading information</li>
                  <li>To upload or transmit viruses or any other type of malicious code</li>
                </ul>
              </section>

              <section className="mb-8">
                <h2 className="text-2xl font-semibold text-foreground mb-4">6. Intellectual Property</h2>
                <p className="text-muted-foreground mb-4">
                  The service and its original content, features, and functionality are and will 
                  remain the exclusive property of QueryCreek and its licensors. The service is 
                  protected by copyright, trademark, and other laws.
                </p>
              </section>

              <section className="mb-8">
                <h2 className="text-2xl font-semibold text-foreground mb-4">7. Privacy Policy</h2>
                <p className="text-muted-foreground mb-4">
                  Your privacy is important to us. Please review our Privacy Policy, which also 
                  governs your use of the service, to understand our practices.
                </p>
              </section>

              <section className="mb-8">
                <h2 className="text-2xl font-semibold text-foreground mb-4">8. Disclaimers</h2>
                <p className="text-muted-foreground mb-4">
                  The information on this service is provided on an &quot;as is&quot; basis. To the fullest 
                  extent permitted by law, QueryCreek excludes all representations, warranties, 
                  conditions and terms relating to our service and the use of this service.
                </p>
              </section>

              <section className="mb-8">
                <h2 className="text-2xl font-semibold text-foreground mb-4">9. Limitation of Liability</h2>
                <p className="text-muted-foreground mb-4">
                  In no event shall QueryCreek, nor its directors, employees, partners, agents, 
                  suppliers, or affiliates, be liable for any indirect, incidental, special, 
                  consequential, or punitive damages, including without limitation, loss of profits, 
                  data, use, goodwill, or other intangible losses.
                </p>
              </section>

              <section className="mb-8">
                <h2 className="text-2xl font-semibold text-foreground mb-4">10. Termination</h2>
                <p className="text-muted-foreground mb-4">
                  We may terminate or suspend your account and bar access to the service immediately, 
                  without prior notice or liability, under our sole discretion, for any reason 
                  whatsoever and without limitation.
                </p>
              </section>

              <section className="mb-8">
                <h2 className="text-2xl font-semibold text-foreground mb-4">11. Changes to Terms</h2>
                <p className="text-muted-foreground mb-4">
                  We reserve the right, at our sole discretion, to modify or replace these terms 
                  at any time. If a revision is material, we will provide at least 30 days notice 
                  prior to any new terms taking effect.
                </p>
              </section>

              <section className="mb-8">
                <h2 className="text-2xl font-semibold text-foreground mb-4">12. Contact Information</h2>
                <p className="text-muted-foreground mb-4">
                  If you have any questions about these Terms and Conditions, please contact us at:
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
