import { queryService } from '@/lib/api/services/queries';
import { authService } from '@/lib/api/services/auth';
import { successResponse, errorResponse, unauthorizedError, validationError } from '@/lib/api/utils/response';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    
    const filters = {
      genre: searchParams.get('genre'),
      responseType: searchParams.get('responseType'),
      agentName: searchParams.get('agentName'),
      userId: searchParams.get('userId'),
      ageCategory: searchParams.get('ageCategory'),
      sortBy: searchParams.get('sortBy') || 'created_at',
      sortOrder: searchParams.get('sortOrder') || 'desc',
      limit: parseInt(searchParams.get('limit') || '50'),
      offset: parseInt(searchParams.get('offset') || '0'),
    };

    // Remove null/undefined filters
    Object.keys(filters).forEach(key => {
      if (filters[key] === null || filters[key] === undefined || filters[key] === 'null') {
        delete filters[key];
      }
    });

    const result = await queryService.list(filters);
    return successResponse(result);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request) {
  try {
    const user = await authService.getCurrentUser();
    if (!user) {
      return unauthorizedError('You must be logged in to create a query');
    }

    const queryData = await request.json();

    // Validate required fields
    if (!queryData.agent_name || !queryData.genre || !queryData.response_type) {
      return validationError('Agent name, genre, and response type are required');
    }

    const result = await queryService.create(queryData, user.id);
    return successResponse(result, 201);
  } catch (error) {
    return errorResponse(error);
  }
}
