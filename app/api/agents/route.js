import { agentService } from '@/lib/api/services/agents';
import { successResponse, errorResponse } from '@/lib/api/utils/response';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || '';
    const limit = parseInt(searchParams.get('limit') || '10');
    
    const agents = await agentService.search(search, limit);
    return successResponse(agents);
  } catch (error) {
    return errorResponse(error);
  }
}
