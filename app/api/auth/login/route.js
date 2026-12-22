import { authService } from '@/lib/api/services/auth';
import { successResponse, errorResponse, validationError, rateLimitError } from '@/lib/api/utils/response';
import { authLimiter, applyRateLimit } from '@/lib/rateLimit';

export async function POST(request) {
  try {
    // Apply rate limiting
    const { blocked, headers } = await applyRateLimit(authLimiter, request);
    if (blocked) {
      return rateLimitError('Too many login attempts. Please try again later.', headers);
    }

    const { email, password } = await request.json();

    // Validate required fields
    if (!email || !password) {
      return validationError('Email and password are required');
    }

    // Sign in user
    const result = await authService.signIn(email, password);

    return successResponse({
      user: result.user,
      message: 'Logged in successfully'
    }, 200, headers);
  } catch (error) {
    return errorResponse(error);
  }
}
