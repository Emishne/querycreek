'use client';

import { useState } from 'react';
import Link from 'next/link';
import { authApi } from '@/lib/api/frontend';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { CheckCircle2 } from 'lucide-react';
import Footer from '../components/Footer';
import ThemeLogo from '../components/ThemeLogo';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess(false);

    try {
      await authApi.resetPassword(email);
      setSuccess(true);
    } catch (error) {
      if (error.isValidationError?.()) {
        setError(error.details?.join(", ") || "Please enter a valid email");
      } else {
        setError(error.message || 'An error occurred. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-muted to-muted/50">
      {/* Back to Home Link */}
      <div className="absolute top-6 right-6">
        <Link href="/">
          <Button variant="ghost" className="text-foreground">
            ← Back to Home
          </Button>
        </Link>
      </div>

      <div className="flex min-h-screen">
        {/* Left Content - Marketing */}
        <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-primary/90 to-primary text-primary-foreground p-12">
          <div className="max-w-md">
            {/* Logo */}
            <div className="mb-12">
              <ThemeLogo width={80} height={80} className="rounded-lg" />
            </div>

            {/* Headline */}
            <h2 className="text-4xl font-bold mb-6">
              Forgot Your Password?
            </h2>

            {/* Description */}
            <p className="text-lg text-primary-foreground/80 mb-8">
              No worries! We&apos;ll help you get back into your account.
            </p>

            {/* Additional Help */}
            <div className="mt-8">
              <p className="text-primary-foreground/80 mb-2">
                Still having trouble?
              </p>
              <Link
                href="/contact"
                className="text-primary-foreground hover:underline"
              >
                Contact Support
              </Link>
            </div>
          </div>
        </div>

        {/* Right Content - Form */}
        <div className="flex-1 flex items-center justify-center p-8">
          <div className="w-full max-w-md">
            <Card>
              <CardHeader className="text-center">
                <CardTitle className="text-3xl">Reset Password</CardTitle>
                <CardDescription>
                  Enter your email address and we&apos;ll send you a link to reset your password.
                </CardDescription>
              </CardHeader>

              <CardContent>
                {success ? (
                  <div className="text-center">
                    <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                      <CheckCircle2 className="w-8 h-8 text-green-600 dark:text-green-400" />
                    </div>
                    <h2 className="text-xl font-semibold text-foreground mb-2">Check Your Email!</h2>
                    <p className="text-muted-foreground mb-4">
                      We&apos;ve sent a password reset link to <strong>{email}</strong>
                    </p>
                    <p className="text-sm text-muted-foreground mb-6">
                      Click the link in the email to reset your password. If you don&apos;t see it, check your spam folder.
                    </p>
                    <Button asChild>
                      <Link href="/login">Back to Login</Link>
                    </Button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-4">
                    {error && (
                      <Alert variant="destructive">
                        <AlertDescription>{error}</AlertDescription>
                      </Alert>
                    )}

                    <div className="space-y-2">
                      <Label htmlFor="email">Email Address</Label>
                      <Input
                        type="email"
                        id="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        placeholder="your.email@example.com"
                      />
                    </div>

                    <Button
                      type="submit"
                      disabled={loading}
                      className="w-full"
                    >
                      {loading ? 'Sending...' : 'Send Reset Link'}
                    </Button>

                    {/* Back to Login Link */}
                    <div className="text-center mt-6">
                      <p className="text-sm text-muted-foreground">
                        Remember your password?{" "}
                        <Link href="/login" className="text-primary hover:underline font-medium">
                          Log in
                        </Link>
                      </p>
                    </div>
                  </form>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
      
      {/* Footer */}
      <Footer />
    </div>
  );
}
