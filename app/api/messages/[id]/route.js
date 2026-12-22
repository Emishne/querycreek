import { messageService } from '@/lib/api/services/messages';
import { authService } from '@/lib/api/services/auth';
import { successResponse, errorResponse, unauthorizedError, validationError } from '@/lib/api/utils/response';

export async function GET(request, { params }) {
  try {
    const user = await authService.getCurrentUser();
    if (!user) {
      return unauthorizedError('You must be logged in to view messages');
    }

    const { id } = await params;
    const message = await messageService.getById(id, user.id);
    
    return successResponse(message);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(request, { params }) {
  try {
    const user = await authService.getCurrentUser();
    if (!user) {
      return unauthorizedError('You must be logged in to update messages');
    }

    const { id } = await params;
    const { action, otherUserId } = await request.json();

    if (action === 'mark_read') {
      await messageService.markAsRead(id, user.id);
      return successResponse({ message: 'Message marked as read' });
    }

    if (action === 'mark_thread_read') {
      // Mark all messages in the thread as read
      if (!otherUserId) {
        return validationError('otherUserId is required for mark_thread_read action');
      }
      await messageService.markThreadAsRead(user.id, otherUserId);
      return successResponse({ message: 'Thread marked as read' });
    }

    return validationError('Invalid action');
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request, { params }) {
  try {
    const user = await authService.getCurrentUser();
    if (!user) {
      return unauthorizedError('You must be logged in to delete messages');
    }

    const { id } = await params;
    await messageService.delete(id, user.id);
    
    return successResponse({ message: 'Message deleted successfully' });
  } catch (error) {
    return errorResponse(error);
  }
}
