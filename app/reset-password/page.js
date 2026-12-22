'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Eye, EyeOff, CheckCircle2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import Footer from '../components/Footer';
import ThemeLogo from '../components/ThemeLogo';

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [sessionReady, setSessionReady] = useState(false);
  const [sessionChecked, setSessionChecked] = useState(false);

  // Handle the auth callback when user arrives via reset link
  useEffect(() => {
    const supabase = createClient();
    if (!supabase) {
      setSessionChecked(true);
      return;
    }

    let subscription;
    let timeoutId;

    // Check if we have a valid session from the reset link
    const checkSession = async () => {
      const { data, error: sessionError } = await supabase.auth.getSession();
      
      if (sessionError) {
        setError('Unable to verify your reset link. Please try again or request a new password reset.');
        setSessionChecked(true);
        return;
      }
      
      const session = data?.session;
      
      if (session) {
        setSessionReady(true);
        setSessionChecked(true);
        if (timeoutId) {
          clearTimeout(timeoutId);
          timeoutId = undefined;
        }
        if (subscription) {
          subscription.unsubscribe();
          subscription = undefined;
        }
      } else {
        // Listen for auth state changes (in case token is in URL hash)
        const { data: authData } = supabase.auth.onAuthStateChange((event, currentSession) => {
          if (event === 'PASSWORD_RECOVERY' || (event === 'SIGNED_IN' && currentSession)) {
            setSessionReady(true);
            setSessionChecked(true);
            if (timeoutId) {
              clearTimeout(timeoutId);
              timeoutId = undefined;
            }
            if (subscription) {
              subscription.unsubscribe();
              subscription = undefined;
            }
          }
        });
        subscription = authData.subscription;
        
        // Set a timeout to mark session as checked even if no valid session found
        timeoutId = setTimeout(() => {
          setSessionChecked(true);
        }, 2000);
      }
    };

    checkSession();

    return () => {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
      if (subscription) {
        subscription.unsubscribe();
      }
    };
  }, []);

  const validatePassword = (pwd) => {
    if (pwd.length < 8) {
      return 'Password must be at least 8 characters long';
    }
    if (pwd.length > 32) {
      return 'Password must be no more than 32 characters long';
    }
    if (/\s/.test(pwd)) {
      return 'Password cannot contain spaces';
    }
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Verify session is ready before allowing password update
    if (!sessionReady) {
      setError('Invalid or expired reset link. Please request a new password reset.');
      return;
    }
    
    setLoading(true);
    setError('');

    // Validate password
    const passwordError = validatePassword(password);
    if (passwordError) {
      setError(passwordError);
      setLoading(false);
      return;
    }

    // Check if passwords match
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      setLoading(false);
      return;
    }

    try {
      const supabase = createClient();
      if (!supabase) {
        throw new Error('Unable to connect to authentication service');
      }

      // Use client-side Supabase directly to update password
      // This works because the reset link established a session in the browser
      const { error: updateError } = await supabase.auth.updateUser({
        password: password
      });

      if (updateError) {
        throw updateError;
      }

      setSuccess(true);
      
      setTimeout(() => {
        router.push('/login');
      }, 3000);
    } catch (err) {
      // Map errors to user-friendly messages without exposing internal details
      if (err.message?.includes('Auth session missing') || 
          err.message?.includes('not authenticated') ||
          err.message?.includes('Invalid login credentials')) {
        setError('Invalid or expired reset link. Please request a new password reset.');
      } else if (err.message?.includes('password')) {
        setError('Password does not meet security requirements. Please use a stronger password.');
      } else {
        setError('An error occurred. Please try again.');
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
              Reset Your Password
            </h2>

            {/* Description */}
            <p className="text-lg text-primary-foreground/80 mb-8">
              Choose a strong password to keep your account secure.
            </p>

            {/* Additional Help */}
            <div className="mt-8">
              <p className="text-primary-foreground/80 mb-2">
                Need help?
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
                  Enter your new password below
                </CardDescription>
              </CardHeader>

              <CardContent>
                {success ? (
                  <div className="text-center">
                    <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                      <CheckCircle2 className="w-8 h-8 text-green-600 dark:text-green-400" />
                    </div>
                    <h2 className="text-xl font-semibold text-foreground mb-2">Password Reset Successful!</h2>
                    <p className="text-muted-foreground mb-4">
                      Your password has been updated successfully.
                    </p>
                    <p className="text-sm text-muted-foreground mb-6">
                      Redirecting you to login...
                    </p>
                    <Button asChild>
                      <Link href="/login">Go to Login</Link>
                    </Button>
                  </div>
                ) : sessionChecked && !sessionReady ? (
                  <div className="text-center">
                    <Alert variant="destructive" className="mb-6">
                      <AlertDescription>
                        Invalid or expired reset link. Please request a new password reset.
                      </AlertDescription>
                    </Alert>
                    <Button asChild>
                      <Link href="/forgot-password">Request New Reset Link</Link>
                    </Button>
                    <p className="text-sm text-muted-foreground mt-4">
                      <Link href="/login" className="text-primary hover:underline">
                        Back to Login
                      </Link>
                    </p>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-4">
                    {error && (
                      <Alert variant="destructive">
                        <AlertDescription>{error}</AlertDescription>
                      </Alert>
                    )}

                    <div className="space-y-2">
                      <Label htmlFor="password">New Password</Label>
                      <div className="relative">
                        <Input
                          type={showPassword ? "text" : "password"}
                          id="password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          required
                          placeholder="Enter new password"
                          className="pr-10"
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                          onClick={() => setShowPassword(!showPassword)}
                        >
                          {showPassword ? (
                            <EyeOff className="h-4 w-4 text-muted-foreground" />
                          ) : (
                            <Eye className="h-4 w-4 text-muted-foreground" />
                          )}
                        </Button>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Must be at least 8 characters
                      </p>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="confirmPassword">Confirm New Password</Label>
                      <div className="relative">
                        <Input
                          type={showConfirmPassword ? "text" : "password"}
                          id="confirmPassword"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          required
                          placeholder="Confirm new password"
                          className="pr-10"
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                          onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        >
                          {showConfirmPassword ? (
                            <EyeOff className="h-4 w-4 text-muted-foreground" />
                          ) : (
                            <Eye className="h-4 w-4 text-muted-foreground" />
                          )}
                        </Button>
                      </div>
                    </div>

                    <Button
                      type="submit"
                      disabled={loading || !sessionChecked}
                      className="w-full"
                    >
                      {loading ? 'Resetting Password...' : (!sessionChecked ? 'Validating reset link...' : 'Reset Password')}
                    </Button>

                    {/* Back to Login Link */}
                    <div className="text-center mt-6">
                      <p className="text-sm text-muted-foreground">
                        <Link href="/login" className="text-primary hover:underline font-medium">
                          Back to Login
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
