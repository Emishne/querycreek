import { authService } from '@/lib/api/services/auth';
import { successResponse, errorResponse, validationError, rateLimitError } from '@/lib/api/utils/response';
import { authLimiter, applyRateLimit } from '@/lib/rateLimit';

export async function POST(request) {
  try {
    // Apply rate limiting (stricter for password reset to prevent email enumeration)
    const { blocked, headers } = await applyRateLimit(authLimiter, request);
    if (blocked) {
      return rateLimitError('Too many password reset requests. Please try again later.', headers);
    }

    const { email } = await request.json();

    // Validate required field
    if (!email) {
      return validationError('Email is required');
    }

    await authService.resetPassword(email);

    return successResponse({
      message: 'Password reset email sent successfully'
    }, 200, headers);
  } catch (error) {
    return errorResponse(error);
  }
}
