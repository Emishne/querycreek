import { authService } from '@/lib/api/services/auth';
import { successResponse, errorResponse } from '@/lib/api/utils/response';

export async function POST() {
  try {
    await authService.signOut();

    return successResponse({
      message: 'Logged out successfully'
    });
  } catch (error) {
    return errorResponse(error);
  }
}
