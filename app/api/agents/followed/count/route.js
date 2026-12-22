import { agentService } from '@/lib/api/services/agents';
import { authService } from '@/lib/api/services/auth';
import { successResponse, errorResponse, unauthorizedError } from '@/lib/api/utils/response';

export async function GET() {
  try {
    const user = await authService.getCurrentUser();
    if (!user) {
      return unauthorizedError('You must be logged in to view your followed agents count');
    }

    const count = await agentService.getFollowedCount(user.id);
    return successResponse({ count });
  } catch (error) {
    return errorResponse(error);
  }
}

