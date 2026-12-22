"use client";

import { useEffect, useState } from 'react';
import { userApi } from "@/lib/api/frontend";
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Loader2, AlertCircle } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Container } from "@/components/ui/container";
import { Alert, AlertDescription } from "@/components/ui/alert";
import logger from '@/lib/logger';

/**
 * Auth Callback Page
 * 
 * This page handles the redirect after email verification or OAuth authentication.
 * User profile creation is now handled automatically by a database trigger
 * (handle_auth_user_confirmed) when the user confirms their email.
 * 
 * This page:
 * 1. Waits for Supabase to process auth tokens from the URL
 * 2. Verifies the user is authenticated
 * 3. Redirects to the dashboard
 */
export default function AuthCallbackPage() {
  const router = useRouter();
  const [status, setStatus] = useState('Processing authentication...');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    if (!supabase) {
      setStatus('Authentication service unavailable. Please try again later.');
      setError(true);
      setLoading(false);
      return;
    }

    let subscription;
    let timeoutId;
    let redirectTimeoutId;
    let isRedirecting = false;

    async function checkAuthAndRedirect() {
      // Guard against multiple concurrent calls
      if (isRedirecting) return;
      isRedirecting = true;
      
      try {
        setStatus('Verifying authentication...');
        
        const profile = await userApi.getProfile();
        
        if (!profile || !profile.id) {
          setStatus('No active session found. Redirecting to login...');
          setError(true);
          redirectTimeoutId = setTimeout(() => router.push('/login'), 2000);
          return;
        }

        logger.info('User authenticated successfully');
        setStatus('Authentication complete! Redirecting to dashboard...');
        setLoading(false);

        redirectTimeoutId = setTimeout(() => {
          router.push('/dashboard');
        }, 1500);

      } catch (err) {
        logger.error('Auth callback error:', err);
        setError(true);
        setLoading(false);
        
        if (err.status === 401) {
          setStatus('Not authenticated. Redirecting to login...');
        } else {
          setStatus('Error processing authentication. Redirecting to login...');
        }
        redirectTimeoutId = setTimeout(() => router.push('/login'), 2000);
      }
    }

    async function handleAuthCallback() {
      try {
        // First check if we already have a session
        const { data, error: sessionError } = await supabase.auth.getSession();
        
        if (sessionError) {
          logger.error('Session error:', sessionError);
          setStatus('Error verifying session. Redirecting to login...');
          setError(true);
          setLoading(false);
          redirectTimeoutId = setTimeout(() => router.push('/login'), 2000);
          return;
        }

        if (data?.session) {
          // Session already exists, proceed to verify profile
          await checkAuthAndRedirect();
        } else {
          // No session yet - listen for auth state changes
          // This handles the case where tokens are in the URL hash
          setStatus('Processing email verification...');
          
          const { data: authData } = supabase.auth.onAuthStateChange(async (event, session) => {
            if (event === 'SIGNED_IN' && session && !isRedirecting) {
              // Session established, now check profile
              // Use authData.subscription directly to avoid timing issues
              authData.subscription.unsubscribe();
              if (timeoutId) {
                clearTimeout(timeoutId);
                timeoutId = undefined;
              }
              await checkAuthAndRedirect();
            }
          });
          subscription = authData.subscription;

          // Set timeout for when auth doesn't complete
          timeoutId = setTimeout(() => {
            if (isRedirecting) return;
            isRedirecting = true;
            
            if (subscription) {
              subscription.unsubscribe();
              subscription = undefined;
            }
            setStatus('Authentication timed out. Redirecting to login...');
            setError(true);
            setLoading(false);
            redirectTimeoutId = setTimeout(() => router.push('/login'), 2000);
          }, 5000);
        }

      } catch (err) {
        logger.error('Auth callback error:', err);
        setError(true);
        setLoading(false);
        setStatus('Error processing authentication. Redirecting to login...');
        redirectTimeoutId = setTimeout(() => router.push('/login'), 2000);
      }
    }

    handleAuthCallback();

    return () => {
      if (subscription) {
        subscription.unsubscribe();
      }
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
      if (redirectTimeoutId) {
        clearTimeout(redirectTimeoutId);
      }
    };
  }, [router]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-muted to-muted/50 flex items-center justify-center p-8">
      <Container size="sm" className="w-full">
        <Card>
          <CardHeader className="text-center">
            <div className="mb-4 flex justify-center">
              {loading ? (
                <Loader2 className="h-12 w-12 text-primary animate-spin" />
              ) : error ? (
                <AlertCircle className="h-12 w-12 text-destructive" />
              ) : (
                <CheckCircle2 className="h-12 w-12 text-green-600" />
              )}
            </div>
            <CardTitle className="text-2xl">
              {loading ? 'Processing...' : error ? 'Error' : 'Complete!'}
            </CardTitle>
            <CardDescription>{status}</CardDescription>
          </CardHeader>

          <CardContent>
            {error ? (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  {status}
                </AlertDescription>
              </Alert>
            ) : (
              <p className="text-sm text-muted-foreground text-center">
                You will be redirected automatically...
              </p>
            )}
          </CardContent>
        </Card>
      </Container>
    </div>
  );
}
