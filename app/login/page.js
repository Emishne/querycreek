"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, CheckCircle2 } from "lucide-react";
import { authApi } from "@/lib/api/frontend";
import { useAuth } from "../hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Container } from "@/components/ui/container";
import Footer from "../components/Footer";
import ThemeLogo from "../components/ThemeLogo";
import logger from '@/lib/logger';

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [showConfirmationMessage, setShowConfirmationMessage] = useState(false);
  
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refreshAuth } = useAuth();

  useEffect(() => {
    // Check if user came from email confirmation
    const confirmed = searchParams.get('confirmed');
    if (confirmed === 'true') {
      setShowConfirmationMessage(true);
    }
  }, [searchParams]);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      await authApi.signIn(email, password);
      logger.info("Login successful");
      
      // Refresh auth state immediately after login
      await refreshAuth();
      
      router.push("/dashboard");
    } catch (error) {
      logger.error("Login error:", error);
      
      if (error.isAuthError?.()) {
        setError("Invalid email or password");
      } else if (error.isValidationError?.()) {
        setError(error.details?.join(", ") || "Please check your input");
      } else {
        setError(error.message || "An unexpected error occurred");
      }
    } finally {
      setLoading(false);
    }
  }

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
              Discover What{" "}
              <span className="text-primary-foreground/80">Agents Want</span>
            </h2>

            {/* Description */}
            <p className="text-lg text-primary-foreground/80 mb-8">
              Join thousands of writers learning from real query successes
            </p>

            {/* Features List */}
            <ul className="space-y-4 mb-12">
              <li className="flex items-center">
                <CheckCircle2 className="w-5 h-5 text-primary-foreground/80 mr-3" />
                <span>Browse successful query letters</span>
              </li>
              <li className="flex items-center">
                <CheckCircle2 className="w-5 h-5 text-primary-foreground/80 mr-3" />
                <span>Learn from community feedback</span>
              </li>
              <li className="flex items-center">
                <CheckCircle2 className="w-5 h-5 text-primary-foreground/80 mr-3" />
                <span>Track literary agents&apos; preferences</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Right Content - Login Form */}
        <div className="flex-1 flex items-center justify-center p-8">
          <Container size="sm" className="w-full">
            <Card>
              <CardHeader className="text-center">
                <CardTitle className="text-3xl">Welcome Back</CardTitle>
                <CardDescription>Sign in to your QueryCreek account</CardDescription>
              </CardHeader>

              <CardContent>
                {/* Confirmation Message */}
                {showConfirmationMessage && (
                  <Alert className="mb-6">
                    <CheckCircle2 className="h-4 w-4" />
                    <AlertTitle>Email Confirmed!</AlertTitle>
                    <AlertDescription>
                      Your email has been successfully confirmed. Please sign in to continue.
                    </AlertDescription>
                  </Alert>
                )}

                {/* Login Form */}
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      type="email"
                      id="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="jane@example.com"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="password">Password</Label>
                    <div className="relative">
                      <Input
                        type={showPassword ? "text" : "password"}
                        id="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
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
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="remember"
                        checked={rememberMe}
                        onCheckedChange={setRememberMe}
                      />
                      <Label htmlFor="remember" className="text-sm font-normal cursor-pointer">
                        Remember me
                      </Label>
                    </div>
                    <Link
                      href="/forgot-password"
                      className="text-sm text-primary hover:underline"
                    >
                      Forgot password?
                    </Link>
                  </div>

                  {error && (
                    <Alert variant="destructive">
                      <AlertDescription>{error}</AlertDescription>
                    </Alert>
                  )}

                  <Button
                    type="submit"
                    disabled={loading}
                    className="w-full"
                  >
                    {loading ? "Signing in..." : "Sign In"}
                  </Button>
                </form>

                {/* Sign Up Link */}
                <div className="text-center mt-6">
                  <p className="text-sm text-muted-foreground">
                    Don&apos;t have an account?{" "}
                    <Link href="/signup" className="text-primary hover:underline font-medium">
                      Sign up
                    </Link>
                  </p>
                </div>
              </CardContent>
            </Card>
          </Container>
        </div>
      </div>
      
      {/* Footer */}
      <Footer />
    </div>
  );
}
