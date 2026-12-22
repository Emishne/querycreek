import { authService } from '@/lib/api/services/auth';
import { userService } from '@/lib/api/services/users';
import { successResponse, errorResponse, validationError, rateLimitError } from '@/lib/api/utils/response';
import { authLimiter, applyRateLimit } from '@/lib/rateLimit';
import logger from '@/lib/logger';

export async function POST(request) {
  try {
    // Apply rate limiting
    const { blocked, headers } = await applyRateLimit(authLimiter, request);
    if (blocked) {
      return rateLimitError('Too many signup attempts. Please try again later.', headers);
    }

    const { email, password, username } = await request.json();

    // Validate required fields
    if (!email || !password || !username) {
      return validationError('Email, password, and username are required');
    }

    // Validate password strength
    if (password.length < 8) {
      return validationError('Password must be at least 8 characters long');
    }

    // Validate password strength
    if (password.length > 32) {
      return validationError('Password must be no more than 32 characters long');
    }

    // Check for spaces in password
    if (/\s/.test(password)) {
      return validationError('Password cannot contain spaces');
    }

    // Sign up user
    const result = await authService.signUp(email, password, username);

    // Create user record in users table
    if (result.user) {
      try {
        await userService.createOrUpdate(
          result.user.id,
          username
        );
      } catch (userError) {
        // Log but don't fail - auth user was created
        logger.error('Failed to create user record:', userError);
      }
    }

    return successResponse({
      user: result.user,
      message: 'Account created successfully'
    }, 201, headers);
  } catch (error) {
    return errorResponse(error);
  }
}
