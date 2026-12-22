import { queryService } from '@/lib/api/services/queries';
import { authService } from '@/lib/api/services/auth';
import { successResponse, errorResponse, unauthorizedError, validationError } from '@/lib/api/utils/response';

export async function GET(request, { params }) {
  try {
    const { id } = await params;
    const comments = await queryService.getComments(id);
    return successResponse(comments);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request, { params }) {
  try {
    const user = await authService.getCurrentUser();
    if (!user) {
      return unauthorizedError('You must be logged in to comment');
    }

    const { id } = await params;
    const { comment } = await request.json();
    
    if (!comment) {
      return validationError('Comment text is required');
    }

    const result = await queryService.addComment(id, comment, user.id);
    return successResponse(result, 201);
  } catch (error) {
    return errorResponse(error);
  }
}
