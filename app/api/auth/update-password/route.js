import { authService } from '@/lib/api/services/auth';
import { successResponse, errorResponse, validationError, unauthorizedError } from '@/lib/api/utils/response';

export async function POST(request) {
  try {
    const { newPassword } = await request.json();

    // Validate required field
    if (!newPassword) {
      return validationError('New password is required');
    }

    // Validate password strength
    if (newPassword.length < 8) {
      return validationError('Password must be at least 8 characters long');
    }

    if (newPassword.length > 32) {
      return validationError('Password must be no more than 32 characters long');
    }

    // Check for spaces in password
    if (/\s/.test(newPassword)) {
      return validationError('Password cannot contain spaces');
    }

    // Verify user is authenticated
    const user = await authService.getCurrentUser();
    if (!user) {
      return unauthorizedError('You must be logged in to update your password');
    }

    await authService.updatePassword(newPassword);

    return successResponse({
      message: 'Password updated successfully'
    });
  } catch (error) {
    return errorResponse(error);
  }
}
