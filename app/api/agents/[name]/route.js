import { agentService } from '@/lib/api/services/agents';
import { authService } from '@/lib/api/services/auth';
import { successResponse, errorResponse } from '@/lib/api/utils/response';

export async function GET(request, { params }) {
  try {
    const { name } = await params;
    const decodedName = decodeURIComponent(name);
    
    const queries = await agentService.getByName(decodedName);
    
    // Add follow status if user is authenticated
    let isFollowing = false;
    try {
      const user = await authService.getCurrentUser();
      if (user) {
        const followStatus = await agentService.getFollowStatus(decodedName, user.id);
        isFollowing = followStatus.following || false;
      }
    } catch (error) {
      // If auth fails, just continue without follow status
    }
    
    return successResponse({
      queries,
      isFollowing
    });
  } catch (error) {
    return errorResponse(error);
  }
}
