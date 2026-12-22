import { messageService } from '@/lib/api/services/messages';
import { authService } from '@/lib/api/services/auth';
import { successResponse, errorResponse, unauthorizedError, validationError } from '@/lib/api/utils/response';

export async function GET(request) {
  try {
    const user = await authService.getCurrentUser();
    if (!user) {
      return unauthorizedError('You must be logged in to view messages');
    }

    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type') || 'inbox';
    const limit = parseInt(searchParams.get('limit') || '50');

    const messages = type === 'sent' 
      ? await messageService.getSent(user.id, limit)
      : await messageService.getInbox(user.id, limit);

    return successResponse(messages);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request) {
  try {
    const user = await authService.getCurrentUser();
    if (!user) {
      return unauthorizedError('You must be logged in to send messages');
    }

    const { recipient, subject, body } = await request.json();

    if (!recipient || !subject || !body) {
      return validationError('Recipient, subject, and body are required');
    }

    const result = await messageService.send(user.id, recipient, subject, body);
    return successResponse(result, 201);
  } catch (error) {
    return errorResponse(error);
  }
}
