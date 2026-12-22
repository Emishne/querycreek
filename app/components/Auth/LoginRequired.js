import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function LoginRequired({ 
  title = "Login Required",
  message = "You need to be logged in to access this page."
}) {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="max-w-md w-full bg-card rounded-lg shadow-md p-8 text-center border border-border">
        <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
          <span className="text-2xl">🔒</span>
        </div>
        <h1 className="text-2xl font-bold text-foreground mb-2">{title}</h1>
        <p className="text-muted-foreground mb-6">{message}</p>
        <div className="space-y-3">
          <Button asChild className="w-full">
            <Link href="/login">Log In</Link>
          </Button>
          <Button asChild variant="secondary" className="w-full">
            <Link href="/signup">Sign Up</Link>
          </Button>
          <Button asChild variant="ghost" className="w-full">
            <Link href="/">← Back to Home</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
