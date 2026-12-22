import { queryService } from '@/lib/api/services/queries';
import { authService } from '@/lib/api/services/auth';
import { successResponse, errorResponse, unauthorizedError, notFoundError, handleApiError } from '@/lib/api/utils/response';

export async function GET(request, { params }) {
  try {
    const { id } = await params;
    const query = await queryService.getById(id);
    
    if (!query) {
      return notFoundError('Query not found');
    }

    return successResponse(query);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(request, { params }) {
  try {
    const user = await authService.getCurrentUser();
    if (!user) {
      return unauthorizedError('You must be logged in to update a query');
    }

    const { id } = await params;
    const updates = await request.json();
    
    const result = await queryService.update(id, updates, user.id);
    return successResponse(result);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request, { params }) {
  try {
    const { id } = await params;
    await queryService.delete(id);
    
    return successResponse({ message: 'Query deleted successfully' });
  } catch (error) {
    return handleApiError(error, 'Delete query');
  }
}
