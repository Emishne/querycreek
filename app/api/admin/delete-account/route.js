import { createClient } from '@supabase/supabase-js';
import { authService } from '@/lib/api/services/auth';
import logger from '@/lib/logger';

// Create Supabase Admin client with service role key
let supabaseAdmin = null;

// Only initialize if we have the required environment variables
if (process.env.NEXT_PUBLIC_SUPABASE_URL && (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY)) {
  supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY
  );
}

export async function POST(request) {
  try {
    // SECURITY: Verify the requesting user is authenticated
    const currentUser = await authService.getCurrentUser();
    if (!currentUser) {
      logger.warn('Unauthenticated delete account attempt');
      return Response.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    // Check if Supabase admin client is initialized
    if (!supabaseAdmin) {
      logger.info('Supabase Admin client not initialized');
      return Response.json(
        { error: 'Service role key not configured. Please contact administrator.' },
        { status: 500 }
      );
    }

    const { userId } = await request.json();

    if (!userId) {
      return Response.json(
        { error: 'User ID is required' },
        { status: 400 }
      );
    }

    // SECURITY: Verify user can only delete their own account
    // Users can only delete their own account, not others
    if (currentUser.id !== userId) {
      logger.warn('User attempted to delete another account', { 
        requesterId: currentUser.id, 
        targetId: userId 
      });
      return Response.json(
        { error: 'You can only delete your own account' },
        { status: 403 }
      );
    }

    logger.info("Account deletion initiated", { userId: currentUser.id });

    // Delete user data from related tables first
    // 1. Delete from users table (this should cascade to other tables if properly configured)
    const { error: userDeleteError } = await supabaseAdmin
      .from('users')
      .delete()
      .eq('id', userId);

    if (userDeleteError) {
      logger.error('Error deleting user data:', userDeleteError);
      return Response.json({ error: userDeleteError.message }, { status: 500 });
    }

    // 2. Delete the auth user (this will also delete their session)
    const { error: authDeleteError } = await supabaseAdmin.auth.admin.deleteUser(userId);

    if (authDeleteError) {
      logger.error('Error deleting auth user:', authDeleteError);
      return Response.json({ error: authDeleteError.message }, { status: 500 });
    }

    logger.info("Account deleted successfully");
    return Response.json({ message: 'Account deleted successfully' });
  } catch (error) {
    logger.error('API route error:', error);
    return Response.json(
      { error: error.message || 'An unexpected error occurred' },
      { status: 500 }
    );
  }
}
