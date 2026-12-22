import { agentService } from '@/lib/api/services/agents';
import { authService } from '@/lib/api/services/auth';
import { successResponse, errorResponse, unauthorizedError } from '@/lib/api/utils/response';

export async function GET(request) {
  try {
    const user = await authService.getCurrentUser();
    if (!user) {
      return unauthorizedError('You must be logged in to view your watchlist');
    }

    // Extract pagination parameters from query string
    const { searchParams } = new URL(request.url);
    const limitParam = searchParams.get('limit');
    const offsetParam = searchParams.get('offset');

    let limit = null;
    if (limitParam !== null) {
      const parsedLimit = Number.parseInt(limitParam, 10);
      if (Number.isNaN(parsedLimit) || !Number.isInteger(parsedLimit) || parsedLimit <= 0) {
        return errorResponse('Invalid "limit" parameter. It must be a positive integer.', 400);
      }
      limit = parsedLimit;
    }

    let offset = null;
    if (offsetParam !== null) {
      const parsedOffset = Number.parseInt(offsetParam, 10);
      if (Number.isNaN(parsedOffset) || !Number.isInteger(parsedOffset) || parsedOffset < 0) {
        return errorResponse('Invalid "offset" parameter. It must be a non-negative integer.', 400);
      }
      offset = parsedOffset;
    }
    const watchlist = await agentService.getWatchlist(user.id, limit, offset);
    return successResponse(watchlist);
  } catch (error) {
    return errorResponse(error);
  }
}
