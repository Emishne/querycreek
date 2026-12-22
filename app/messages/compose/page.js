"use client";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { messageApi } from "@/lib/api/frontend";
import { Button, Card, CardContent, Container, Alert, AlertDescription, Label, Textarea } from "@/components/ui";
import { CheckCircle2, XCircle } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import ProtectedRoute from "../../components/Auth/ProtectedRoute";
import NavBar from "../../components/Navigation/NavBar";
import Footer from "../../components/Footer";
import FormField from "../../components/Forms/FormField";
import logger from '@/lib/logger';

function ComposeMessageContent() {
  const { user, username, unreadCount } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const toUsername = searchParams.get('to');
  const replySubject = searchParams.get('subject');
  const replyMessage = searchParams.get('message');
  
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  
  const [to, setTo] = useState(toUsername || "");
  const [subject, setSubject] = useState(replySubject || "");
  const [message, setMessage] = useState(replyMessage ? decodeURIComponent(replyMessage) : "");

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    setSuccess(false);

    try {
      if (!to.trim()) {
        setError("Please enter a recipient username");
        return;
      }

      // Prevent sending messages to yourself
      if (username && to.trim().toLowerCase() === username.toLowerCase()) {
        setError("You cannot send messages to yourself");
        return;
      }

      if (!subject.trim()) {
        setError("Please enter a subject");
        return;
      }

      if (!message.trim()) {
        setError("Please enter a message");
        return;
      }

      // Send the message via API
      await messageApi.send(to.trim(), subject.trim(), message.trim());

      setSuccess(true);
      setTo("");
      setSubject("");
      setMessage("");
      
      // Redirect to messages page after 2 seconds
      setTimeout(() => {
        router.push('/messages');
      }, 2000);

    } catch (error) {
      logger.error("Error:", error);
      setError(error.message || "An unexpected error occurred. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <NavBar user={user} unreadCount={unreadCount} />

      <main className="flex-1">
        <Container size="sm" className="py-8">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-2xl font-bold text-foreground mb-2">Compose Message</h1>
            <p className="text-muted-foreground">Send a message to another user</p>
          </div>

          {/* Success Message */}
          {success && (
            <Alert className="mb-6 bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-900">
              <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400" />
              <AlertDescription className="text-green-800 dark:text-green-300">
                Message sent successfully! Redirecting to messages...
              </AlertDescription>
            </Alert>
          )}

          {/* Error Message */}
          {error && (
            <Alert variant="destructive" className="mb-6">
              <XCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Message Form */}
          <Card>
            <CardContent className="p-6">
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* To Field */}
                <FormField
                  label="To"
                id="to"
                type="text"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                placeholder="Enter username"
                required
              />

              {/* Subject Field */}
              <FormField
                label="Subject"
                id="subject"
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Enter subject"
                required
              />

              {/* Message Field */}
              <div className="space-y-2">
                <Label htmlFor="message">Message</Label>
                <Textarea
                  id="message"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  rows={8}
                  placeholder="Type your message here..."
                  required
                />
              </div>

              {/* Submit Button */}
              <div className="flex justify-end space-x-4">
                <Button variant="outline" asChild>
                  <Link href="/messages">Cancel</Link>
                </Button>
                <Button
                  type="submit"
                  disabled={submitting}
                >
                  {submitting ? "Sending..." : "Send Message"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
        </Container>
      </main>
      
      <Footer />
    </div>
  );
}

export default function ComposeMessagePage() {
  return (
    <ProtectedRoute>
      <ComposeMessageContent />
    </ProtectedRoute>
  );
}
