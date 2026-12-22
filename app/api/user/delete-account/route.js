import { createClient } from '@/lib/supabase/server';
import { authService } from '@/lib/api/services/auth';
import { successResponse, unauthorizedError, errorResponse, rateLimitError } from '@/lib/api/utils/response';
import { accountDeletionLimiter, checkRateLimit } from '@/lib/rateLimit';
import logger from '@/lib/logger';

/**
 * API endpoint for users to delete their own account.
 * Uses a SECURITY DEFINER database function that ensures users
 * can only delete their own account via auth.uid().
 */
export async function POST() {
  try {
    // Verify the requesting user is authenticated
    const currentUser = await authService.getCurrentUser();
    if (!currentUser) {
      logger.warn('Unauthenticated delete account attempt');
      return unauthorizedError('Authentication required');
    }

    // Rate limit: 3 requests per hour per user
    // This prevents abuse while allowing retries for users who encounter errors
    const rateLimitResult = await checkRateLimit(accountDeletionLimiter, `delete-account:${currentUser.id}`);
    if (rateLimitResult && !rateLimitResult.success) {
      const headers = {
        'X-RateLimit-Limit': rateLimitResult.limit.toString(),
        'X-RateLimit-Remaining': rateLimitResult.remaining.toString(),
        'X-RateLimit-Reset': rateLimitResult.reset.toString(),
      };
      return rateLimitError('Too many deletion attempts. Please try again later.', headers);
    }

    logger.info("Account deletion initiated", { userId: currentUser.id });

    // Use the secure RPC function to delete the account
    // This function uses SECURITY DEFINER and auth.uid() to ensure
    // users can only delete their own account - no userId parameter needed
    const supabase = await createClient();
    const { error } = await supabase.rpc('delete_own_account');

    if (error) {
      logger.error('Error deleting account:', error);
      return errorResponse({ message: 'Failed to delete account. Please try again or contact support.' }, 500);
    }

    logger.info("Account deleted successfully", { userId: currentUser.id });

    // Sign out the user to ensure session cleanup
    try {
      await authService.signOut();
    } catch (signOutError) {
      // Account is already deleted; log sign-out failure but still return success
      logger.warn('Error signing out user after account deletion:', signOutError);
    }

    return successResponse({ message: 'Account deleted successfully' });
  } catch (error) {
    logger.error('API route error:', error);
    return errorResponse({ message: 'An unexpected error occurred. Please try again or contact support.' }, 500);
  }
}
