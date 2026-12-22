'use client';

import { useState } from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import NavBar from '../components/Navigation/NavBar';
import Footer from '../components/Footer';
import { 
  Container, 
  Heading, 
  Card, 
  CardContent,
  Button,
  Input,
  Label,
  Textarea,
  Alert,
  AlertDescription
} from '@/components/ui';
import logger from '@/lib/logger';
import { toast } from 'sonner';

export default function ContactPage() {
  const { user, unreadCount } = useAuth();
  const [formData, setFormData] = useState({
    subject: '',
    email: '',
    message: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState(null);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSubmitStatus(null);

    try {
      // Validate required fields
      if (!formData.subject.trim() || !formData.email.trim() || !formData.message.trim()) {
        setSubmitStatus({ type: 'error', message: 'All fields are required.' });
        return;
      }

      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.email)) {
        setSubmitStatus({ type: 'error', message: 'Please enter a valid email address.' });
        return;
      }

      // Send the contact message via API
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          subject: formData.subject.trim(),
          email: formData.email.trim(),
          message: formData.message.trim()
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        setSubmitStatus({ type: 'error', message: errorData.error || 'Failed to send message. Please try again.' });
        return;
      }

      // Reset form
      setFormData({
        subject: '',
        email: '',
        message: ''
      });

      setSubmitStatus({ type: 'success', message: 'Thank you for your message! We\'ll get back to you soon.' });
      toast.success('Message sent successfully!');

    } catch (error) {
      logger.error('Contact form error:', error);
      setSubmitStatus({ type: 'error', message: 'An unexpected error occurred. Please try again.' });
      toast.error('Failed to send message');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <NavBar user={user} unreadCount={unreadCount} />

      <main className="flex-1">
        <Container className="py-12">
        <Card className="max-w-3xl mx-auto">
          <CardContent className="p-8">
            <div className="text-center mb-8">
              <Heading level={1} className="mb-4">
                Contact Us
              </Heading>
              <p className="text-lg text-muted-foreground">
                Have a question, suggestion, or need help? We&apos;d love to hear from you!
              </p>
            </div>

            {/* Contact Form */}
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Subject Field */}
              <div className="space-y-2">
                <Label htmlFor="subject">
                  Subject <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="subject"
                  name="subject"
                  value={formData.subject}
                  onChange={handleInputChange}
                  required
                  placeholder="What's this about?"
                />
              </div>

              {/* Email Field */}
              <div className="space-y-2">
                <Label htmlFor="email">
                  Your Email <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  required
                  placeholder="your.email@example.com"
                />
              </div>

              {/* Message Field */}
              <div className="space-y-2">
                <Label htmlFor="message">
                  Message <span className="text-destructive">*</span>
                </Label>
                <Textarea
                  id="message"
                  name="message"
                  value={formData.message}
                  onChange={handleInputChange}
                  required
                  rows={6}
                  placeholder="Tell us more about your question or feedback..."
                  className="resize-vertical"
                />
              </div>

              {/* Submit Button */}
              <div className="pt-4">
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full"
                  size="lg"
                >
                  {isSubmitting ? 'Sending...' : 'Send Message'}
                </Button>
              </div>
            </form>

            {/* Status Messages */}
            {submitStatus && (
              <Alert 
                variant={submitStatus.type === 'success' ? 'default' : 'destructive'} 
                className="mt-6"
              >
                {submitStatus.type === 'success' ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  <AlertCircle className="h-4 w-4" />
                )}
                <AlertDescription>{submitStatus.message}</AlertDescription>
              </Alert>
            )}            
          </CardContent>
        </Card>
        </Container>
      </main>
      
      <Footer />
    </div>
  );
}
