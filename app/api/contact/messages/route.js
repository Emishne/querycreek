import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { handleApiError, successResponse } from '@/lib/api/utils/response';
import logger from '@/lib/logger';

export async function GET(request) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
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
      return NextResponse.json(
        { error: 'Unable to verify admin status' },
        { status: 500 }
      );
    }
    
    if (!profile?.is_admin) {
      logger.warn('Non-admin user attempted to access contact messages', { userId: user.id });
      return NextResponse.json(
        { error: 'Admin access required' },
        { status: 403 }
      );
    }

    const { data, error } = await supabase
      .from('contact_messages')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;

    return successResponse({ data: data || [] });
  } catch (error) {
    return handleApiError(error, 'Failed to fetch contact messages');
  }
}

// NOTE: POST endpoint for contact messages is at /api/contact (with rate limiting)
// This file only handles admin operations (GET for listing)
