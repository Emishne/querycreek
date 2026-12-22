"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, CheckCircle2 } from "lucide-react";
import { authApi } from "@/lib/api/frontend";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import Footer from "../components/Footer";
import ThemeLogo from "../components/ThemeLogo";
import logger from '@/lib/logger';

export default function SignupPage() {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  
  const router = useRouter();

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError("");

    // Client-side validation
    if (!email.trim()) {
      setError("Email is required");
      setLoading(false);
      return;
    }

    if (!password) {
      setError("Password is required");
      setLoading(false);
      return;
    }

    if (!username.trim()) {
      setError("Username is required");
      setLoading(false);
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setError("Please enter a valid email address");
      setLoading(false);
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match");
      setLoading(false);
      return;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters long");
      setLoading(false);
      return;
    }

    if (password.length > 32) {
      setError("Password must be no more than 32 characters long");
      setLoading(false);
      return;
    }

    // Check for spaces in password
    if (/\s/.test(password)) {
      setError("Password cannot contain spaces");
      setLoading(false);
      return;
    }

    if (username.length < 5 || username.length > 32) {
      setError("Username must be between 5 and 32 characters");
      setLoading(false);
      return;
    }

    if (!/^[a-zA-Z0-9_]+$/.test(username)) {
      setError("Username can only contain letters, numbers, and underscores");
      setLoading(false);
      return;
    }

    try {
      logger.info("Attempting signup");
      await authApi.signUp(email.trim(), password, username.trim());
      
      logger.info("Signup successful");
      toast.success("Signup successful! Please check your email for confirmation link.");
      
      setTimeout(() => {
        router.push("/login");
      }, 1500);
    } catch (error) {
      logger.error("Signup error:", error);
      
      if (error.isValidationError?.()) {
        setError(error.details?.join(", ") || "Please check your input");
      } else if (error.message?.includes("already")) {
        setError("This email or username is already registered");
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
              Join the{" "}
              <span className="text-primary-foreground/80">Query Revolution</span>{` - it's free!`}
            </h2>

            {/* Description */}
            <p className="text-lg text-primary-foreground/80 mb-8">
              Start sharing your query experiences and learn from other writers
            </p>

            {/* Features List */}
            <ul className="space-y-4 mb-12">
              <li className="flex items-center">
                <CheckCircle2 className="w-5 h-5 text-primary-foreground/80 mr-3" />
                <span>Share your query letters</span>
              </li>
              <li className="flex items-center">
                <CheckCircle2 className="w-5 h-5 text-primary-foreground/80 mr-3" />
                <span>Track agent responses</span>
              </li>
              <li className="flex items-center">
                <CheckCircle2 className="w-5 h-5 text-primary-foreground/80 mr-3" />
                <span>Connect with other writers</span>
              </li>
              <li className="flex items-center">
                <CheckCircle2 className="w-5 h-5 text-primary-foreground/80 mr-3" />
                <span>Get insights from the community</span>
              </li>
              <li className="flex items-center">
                <CheckCircle2 className="w-5 h-5 text-primary-foreground/80 mr-3" />
                <span>Analyze WHY some queries work</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Right Content - Signup Form */}
        <div className="flex-1 flex items-center justify-center p-8">
          <div className="w-full max-w-md">
            <Card>
              <CardHeader className="text-center">
                <CardTitle className="text-3xl">Create Account</CardTitle>
                <CardDescription>Join QueryCreek and start your journey</CardDescription>
              </CardHeader>

              <CardContent>
                {/* Signup Form */}
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="username">Create a Username</Label>
                    <Input
                      type="text"
                      id="username"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="your_username"
                      required
                    />
                    <p className="text-xs text-muted-foreground">
                      Only letters, numbers, and underscores allowed (5-32 characters)
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email">E-Mail Address</Label>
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
                    <p className="text-xs text-muted-foreground">
                      8 to 32 characters.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="confirmPassword">Confirm your Password</Label>
                    <div className="relative">
                      <Input
                        type={showConfirmPassword ? "text" : "password"}
                        id="confirmPassword"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        required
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
                    {loading ? "Creating account..." : "Join"}
                  </Button>
                </form>

                {/* Sign In Link */}
                <div className="text-center mt-6">
                  <p className="text-sm text-muted-foreground">
                    Already have an account?{" "}
                    <Link href="/login" className="text-primary hover:underline font-medium">
                      Sign in
                    </Link>
                  </p>
                </div>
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
