import { createClient } from '@supabase/supabase-js';
import { createClient as createServerClient } from '@/lib/supabase/server';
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
    // SECURITY: Verify user is authenticated
    const supabase = await createServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError || !user) {
      return Response.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }
    
    // SECURITY: Verify user has admin privileges
    const { data: profile, error: profileError } = await supabase
      .from('users')
      .select('is_admin')
      .eq('id', user.id)
      .single();
    
    if (profileError) {
      logger.error('Error fetching user profile for admin check', { userId: user.id, error: profileError });
      return Response.json(
        { error: 'Unable to verify admin status' },
        { status: 500 }
      );
    }
    
    if (!profile?.is_admin) {
      logger.warn('Non-admin user attempted to update password', { userId: user.id });
      return Response.json(
        { error: 'Admin access required' },
        { status: 403 }
      );
    }

    // Check if Supabase admin client is initialized
    if (!supabaseAdmin) {
      logger.error('Supabase admin client not initialized');
      return Response.json(
        { error: 'Service unavailable. Please contact administrator.' },
        { status: 500 }
      );
    }

    const { userId, newPassword } = await request.json();

    if (!userId || !newPassword) {
      return Response.json(
        { error: 'User ID and new password are required' },
        { status: 400 }
      );
    }

    if (newPassword.length < 8) {
      return Response.json(
        { error: 'Password must be at least 8 characters long' },
        { status: 400 }
      );
    }

    if (newPassword.length > 32) {
      return Response.json(
        { error: 'Password must be no more than 32 characters long' },
        { status: 400 }
      );
    }

    if (/\s/.test(newPassword)) {
      return Response.json(
        { error: 'Password cannot contain spaces' },
        { status: 400 }
      );
    }

    // Use Supabase Admin API to update the user's password
    const { data, error } = await supabaseAdmin.auth.admin.updateUserById(
      userId,
      { password: newPassword }
    );

    if (error) {
      logger.error('Supabase Admin API error:', error);
      return Response.json(
        { error: error.message },
        { status: 500 }
      );
    }

    logger.info('Admin updated user password', { adminId: user.id, targetUserId: userId });
    
    return Response.json({ 
      success: true, 
      message: 'Password updated successfully',
      data 
    });

  } catch (error) {
    logger.error('API error:', error);
    return Response.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
