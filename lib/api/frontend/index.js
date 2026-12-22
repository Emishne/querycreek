/**
 * Frontend API Client
 * 
 * Centralized exports for all API client modules
 * Use these in React components instead of direct Supabase calls
 * 
 * @example
 * import { authApi, queryApi } from '@/lib/api/frontend';
 * 
 * // In a component
 * const queries = await queryApi.list({ genre: 'Fantasy' });
 * const result = await authApi.signIn(email, password);
 */

export { authApi } from './auth';
export { queryApi } from './queries';
export { agentApi } from './agents';
export { messageApi } from './messages';
export { userApi } from './users';
export { contactApi } from './contact';
export { notificationApi } from './notifications';

// Re-export the API client and error class for advanced usage
export { apiClient, ApiError } from '../client';
