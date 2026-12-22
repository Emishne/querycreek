"use client";
import Link from "next/link";
import { ShieldAlert, LogIn } from "lucide-react";
import { Button, Card, CardContent, Container } from "@/components/ui";

/**
 * AccessDenied - Displayed when user lacks permission to view a page
 * @param {string} reason - "login" for unauthenticated, "admin" for non-admin users
 */
export default function AccessDenied({ reason = "admin" }) {
  const isLoginRequired = reason === "login";

  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <Container size="sm">
        <Card>
          <CardContent className="p-8 text-center">
            <div className="w-16 h-16 bg-destructive/10 rounded-full flex items-center justify-center mx-auto mb-6">
              {isLoginRequired ? (
                <LogIn className="w-8 h-8 text-destructive" />
              ) : (
                <ShieldAlert className="w-8 h-8 text-destructive" />
              )}
            </div>

            <h1 className="text-2xl font-bold text-foreground mb-2">
              {isLoginRequired ? "Login Required" : "Access Denied"}
            </h1>

            <p className="text-muted-foreground mb-6">
              {isLoginRequired
                ? "You need to be logged in to view this page."
                : "You don't have permission to access this page. This area is restricted to administrators."}
            </p>

            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              {isLoginRequired ? (
                <>
                  <Button asChild>
                    <Link href="/login">Log In</Link>
                  </Button>
                  <Button variant="outline" asChild>
                    <Link href="/signup">Sign Up</Link>
                  </Button>
                </>
              ) : (
                <Button asChild>
                  <Link href="/">Go to Homepage</Link>
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </Container>
    </div>
  );
}
