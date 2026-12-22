import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { handleApiError, successResponse } from '@/lib/api/utils/response';

export async function POST(request, { params }) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { commentId } = await params;

    // Check if already liked
    const { data: existingLike } = await supabase
      .from('comment_likes')
      .select('id')
      .eq('user_id', user.id)
      .eq('comment_id', commentId)
      .single();

    if (existingLike) {
      return NextResponse.json(
        { error: 'Comment already liked' },
        { status: 400 }
      );
    }

    // Add like
    const { error: insertError } = await supabase
      .from('comment_likes')
      .insert([{ user_id: user.id, comment_id: commentId }]);

    if (insertError) throw insertError;

    return successResponse({ message: 'Comment liked successfully' });
  } catch (error) {
    return handleApiError(error, 'Failed to like comment');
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

    const { commentId } = await params;

    // Remove like
    const { error: deleteError } = await supabase
      .from('comment_likes')
      .delete()
      .eq('user_id', user.id)
      .eq('comment_id', commentId);

    if (deleteError) throw deleteError;

    return successResponse({ message: 'Comment unliked successfully' });
  } catch (error) {
    return handleApiError(error, 'Failed to unlike comment');
  }
}

export async function GET(request, { params }) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    const { commentId } = await params;

    // Get like count
    const { data: likes, error } = await supabase
      .from('comment_likes')
      .select('id, user_id')
      .eq('comment_id', commentId);

    if (error) throw error;

    const likeCount = likes?.length || 0;
    const isLiked = user ? likes?.some(like => like.user_id === user.id) : false;

    return successResponse({ likeCount, isLiked });
  } catch (error) {
    return handleApiError(error, 'Failed to get comment like status');
  }
}
