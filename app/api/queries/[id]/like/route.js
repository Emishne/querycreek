import { queryService } from '@/lib/api/services/queries';
import { authService } from '@/lib/api/services/auth';
import { successResponse, errorResponse, unauthorizedError } from '@/lib/api/utils/response';

export async function POST(request, { params }) {
  try {
    const user = await authService.getCurrentUser();
    if (!user) {
      return unauthorizedError('You must be logged in to like a query');
    }

    const { id } = await params;
    const result = await queryService.toggleLike(id, user.id);
    
    return successResponse(result);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function GET(request, { params }) {
  try {
    const { id } = await params;
    
    // Get current user from auth (if logged in)
    const user = await authService.getCurrentUser();
    
    const likeCount = await queryService.getLikeCount(id);
    const isLiked = user ? await queryService.getUserLikeStatus(id, user.id) : false;
    
    return successResponse({ likeCount, isLiked });
  } catch (error) {
    return errorResponse(error);
  }
}
