import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { handleApiError, successResponse } from '@/lib/api/utils/response';
import logger from '@/lib/logger';

export async function PATCH(request, { params }) {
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
      logger.warn('Non-admin user attempted to update contact message', { userId: user.id });
      return NextResponse.json(
        { error: 'Admin access required' },
        { status: 403 }
      );
    }

    const { id: messageId } = await params;
    const { is_read = true, admin_notes } = await request.json();

    // Only these two fields can be changed
    const updates = { is_read: is_read === true };
    if (typeof admin_notes === 'string') updates.admin_notes = admin_notes;

    const { data, error } = await supabase
      .from('contact_messages')
      .update(updates)
      .eq('id', messageId)
      .select()
      .single();

    if (error) throw error;

    return successResponse(data);
  } catch (error) {
    return handleApiError(error, 'Failed to update contact message');
  }
}

export async function DELETE(request, { params }) {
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
      logger.warn('Non-admin user attempted to delete contact message', { userId: user.id });
      return NextResponse.json(
        { error: 'Admin access required' },
        { status: 403 }
      );
    }

    const { id: messageId } = await params;

    const { error } = await supabase
      .from('contact_messages')
      .delete()
      .eq('id', messageId);

    if (error) throw error;

    return successResponse({ message: 'Contact message deleted successfully' });
  } catch (error) {
    return handleApiError(error, 'Failed to delete contact message');
  }
}
