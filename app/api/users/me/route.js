import { userService } from '@/lib/api/services/users';
import { authService } from '@/lib/api/services/auth';
import { successResponse, errorResponse, unauthorizedError } from '@/lib/api/utils/response';

export async function GET() {
  try {
    const user = await authService.getCurrentUser();
    if (!user) {
      return unauthorizedError('You must be logged in to view your profile');
    }

    const profile = await userService.getProfile(user.id);
    return successResponse({ ...profile, email: user.email });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(request) {
  try {
    const user = await authService.getCurrentUser();
    if (!user) {
      return unauthorizedError('You must be logged in to update your profile');
    }

    const updates = await request.json();
    
    // SECURITY: Remove protected fields that users cannot modify
    // is_admin can only be set via service_role (Supabase dashboard/server-side)
    const { is_admin, id, user_id, created_at, ...allowedUpdates } = updates;
    
    const result = await userService.updateProfile(user.id, allowedUpdates);
    
    return successResponse({ ...result, email: user.email });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request) {
  try {
    const user = await authService.getCurrentUser();
    if (!user) {
      return unauthorizedError('You must be logged in to create your profile');
    }

    const profileData = await request.json();
    const result = await userService.createProfile(user.id, profileData);
    
    return successResponse({ ...result, email: user.email }, 201);
  } catch (error) {
    return errorResponse(error);
  }
}
