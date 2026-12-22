import { agentService } from '@/lib/api/services/agents';
import { authService } from '@/lib/api/services/auth';
import { successResponse, errorResponse, unauthorizedError } from '@/lib/api/utils/response';

export async function POST(request, { params }) {
  try {
    const user = await authService.getCurrentUser();
    if (!user) {
      return unauthorizedError('You must be logged in to follow agents');
    }

    const { name } = await params;
    const decodedName = decodeURIComponent(name);
    const { followType } = await request.json().catch(() => ({}));
    
    const result = await agentService.toggleFollow(
      decodedName,
      user.id,
      followType || 'track'
    );
    
    return successResponse(result);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function GET(request, { params }) {
  try {
    const user = await authService.getCurrentUser();
    if (!user) {
      return unauthorizedError('You must be logged in to check follow status');
    }

    const { name } = await params;
    const decodedName = decodeURIComponent(name);
    
    const status = await agentService.getFollowStatus(decodedName, user.id);
    return successResponse(status);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request, { params }) {
  try {
    const user = await authService.getCurrentUser();
    if (!user) {
      return unauthorizedError('You must be logged in to unfollow agents');
    }

    const { name } = await params;
    const decodedName = decodeURIComponent(name);
    
    // Use toggleFollow which handles both follow and unfollow
    const result = await agentService.toggleFollow(decodedName, user.id, 'track');
    return successResponse(result);
  } catch (error) {
    return errorResponse(error);
  }
}
