import { createClient } from '@/lib/supabase/server';
import logger from '@/lib/logger';
import { contactLimiter, applyRateLimit } from '@/lib/rateLimit';
import { successResponse, validationError, errorResponse, rateLimitError } from '@/lib/api/utils/response';

export async function POST(request) {
  try {
    // Apply rate limiting to prevent spam
    const { blocked, headers } = await applyRateLimit(contactLimiter, request);
    if (blocked) {
      return rateLimitError('Too many contact requests. Please try again later.', headers);
    }

    const { subject, email, message } = await request.json();

    // Validate required fields
    if (!subject || !email || !message) {
      return validationError('All fields are required');
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return validationError('Invalid email format');
    }

    if (String(message).length > 10000 || String(subject).length > 255) {
      return validationError('Your subject or message is too long');
    }

    // Store the contact message in the database
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('contact_messages')
      .insert([
        {
          subject: subject.trim(),
          email: email.trim(),
          message: message.trim(),
          created_at: new Date().toISOString()
        }
      ]);

    if (error) {
      logger.error('Error storing contact message:', error);
      return errorResponse({ message: 'Failed to store message' }, 500);
    }

    // TODO: Send email notification to admin (configure CONTACT_EMAIL env var)
    // This would require an email service like SendGrid, Resend, or Nodemailer
    // For now, the message is stored in the database and can be viewed in the admin panel

    return successResponse(
      { message: 'Contact message received successfully' },
      200,
      headers
    );

  } catch (error) {
    logger.error('Contact API error:', error);
    return errorResponse(error);
  }
}
