import { createClient } from '@/lib/supabase/server';
import { dataExportLimiter, checkRateLimit } from '@/lib/rateLimit';
import { unauthorizedError, errorResponse, rateLimitError } from '@/lib/api/utils/response';
import logger from '@/lib/logger';

/**
 * GET /api/users/me/export
 * 
 * GDPR Data Portability endpoint (Article 20)
 * Exports all user data in JSON format for download
 * 
 * Rate limited to 1 request per hour per user
 */
export async function GET() {
  try {
    const supabase = await createClient();
    
    // Get current user
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError || !user) {
      return unauthorizedError('You must be logged in to export your data');
    }

    // Apply rate limiting using user ID (not IP) for authenticated endpoint
    try {
      const rateLimitResult = await checkRateLimit(dataExportLimiter, `user:${user.id}`);
      if (rateLimitResult && !rateLimitResult.success) {
        const headers = {
          'X-RateLimit-Limit': rateLimitResult.limit.toString(),
          'X-RateLimit-Remaining': rateLimitResult.remaining.toString(),
          'X-RateLimit-Reset': rateLimitResult.reset.toString(),
        };
        return rateLimitError('You can only export your data once per hour. Please try again later.', headers);
      }
    } catch (rateLimitErr) {
      // Rate limiting failed, log but continue (don't block export)
      logger.warn('Rate limit check failed for data export', { error: rateLimitErr.message });
    }

    logger.info('Data export requested', { userId: user.id });

    // Fetch all user data with error handling
    const profileResult = await supabase
      .from('users')
      .select('id, username, created_at')
      .eq('id', user.id)
      .single();
    
    if (profileResult.error) {
      logger.error('Failed to fetch profile for export:', profileResult.error);
      return errorResponse({ message: 'Failed to export profile data. Please try again.' }, 500);
    }
    
    const queriesResult = await supabase
      .from('query_letters')
      .select('id, agent_name, agency, genre, age_category, query_letter_text, response_type, agent_feedback, date_queried, date_responded, submit_anonymously, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });
    
    if (queriesResult.error) {
      logger.error('Failed to fetch queries for export:', queriesResult.error);
      return errorResponse({ message: 'Failed to export query letters. Please try again.' }, 500);
    }
    
    const commentsResult = await supabase
      .from('query_comments')
      .select('id, query_id, comment_text, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });
    
    if (commentsResult.error) {
      logger.error('Failed to fetch comments for export:', commentsResult.error);
      return errorResponse({ message: 'Failed to export comments. Please try again.' }, 500);
    }
    
    const likesResult = await supabase
      .from('query_likes')
      .select('id, query_id, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });
    
    if (likesResult.error) {
      logger.error('Failed to fetch likes for export:', likesResult.error);
      return errorResponse({ message: 'Failed to export likes. Please try again.' }, 500);
    }
    
    const followsResult = await supabase
      .from('agent_follows')
      .select('id, agent_name, follow_type, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });
    
    if (followsResult.error) {
      logger.error('Failed to fetch follows for export:', followsResult.error);
      return errorResponse({ message: 'Failed to export agent follows. Please try again.' }, 500);
    }
    
    const messagesResult = await supabase
      .from('messages')
      .select('id, recipient_id, subject, message_text, created_at')
      .eq('sender_id', user.id)
      .order('created_at', { ascending: false });
    
    if (messagesResult.error) {
      logger.error('Failed to fetch messages for export:', messagesResult.error);
      return errorResponse({ message: 'Failed to export messages. Please try again.' }, 500);
    }

    // Build export object
    const exportData = {
      exportedAt: new Date().toISOString(),
      exportVersion: '1.0',
      
      profile: { ...profileResult.data, email: user.email },
      
      queryLetters: queriesResult.data || [],
      
      comments: commentsResult.data || [],
      
      likes: likesResult.data || [],
      
      agentFollows: followsResult.data || [],
      
      sentMessages: messagesResult.data || [],
      
      metadata: {
        totalQueryLetters: queriesResult.data?.length || 0,
        totalComments: commentsResult.data?.length || 0,
        totalLikes: likesResult.data?.length || 0,
        totalAgentFollows: followsResult.data?.length || 0,
        totalSentMessages: messagesResult.data?.length || 0
      }
    };

    // Log successful export (without sensitive data)
    logger.info('Data export completed', { 
      userId: user.id,
      queryCount: exportData.metadata.totalQueryLetters,
      commentCount: exportData.metadata.totalComments
    });

    // Return as downloadable JSON file
    const jsonString = JSON.stringify(exportData, null, 2);
    const filename = `querycreek-data-export-${new Date().toISOString().split('T')[0]}.json`;

    return new Response(jsonString, {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Content-Disposition': `attachment; filename="${filename}"`
      }
    });

  } catch (error) {
    logger.error('Data export failed:', error);
    return errorResponse({ message: 'Failed to export data. Please try again later.' }, 500);
  }
}
