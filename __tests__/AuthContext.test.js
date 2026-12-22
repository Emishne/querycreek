/**
 * @jest-environment jsdom
 */

import React from 'react';
import { render, waitFor, act } from '@testing-library/react';

// Mock the dependencies before importing AuthContext
jest.mock('@/lib/supabase/client', () => ({
  createClient: jest.fn()
}));

jest.mock('@/lib/api/frontend', () => ({
  userApi: {
    getProfile: jest.fn()
  },
  messageApi: {
    getInbox: jest.fn()
  },
  authApi: {
    signOut: jest.fn()
  }
}));

jest.mock('@/lib/logger', () => ({
  __esModule: true,
  default: {
    debug: jest.fn(),
    error: jest.fn(),
    warn: jest.fn(),
    info: jest.fn()
  }
}));

// Import after mocks are set up
import { AuthProvider, AuthContext } from '@/app/contexts/AuthContext';
import { createClient } from '@/lib/supabase/client';
import { userApi, messageApi } from '@/lib/api/frontend';

describe('AuthContext - API Call Optimization', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Reset the mock implementations
    createClient.mockReset();
    userApi.getProfile.mockReset();
    messageApi.getInbox.mockReset();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('Initial auth check optimization', () => {
    it('should NOT call userApi.getProfile when no Supabase session exists', async () => {
      // Mock Supabase client with no session
      const mockSupabase = {
        auth: {
          getSession: jest.fn().mockResolvedValue({
            data: { session: null }
          })
        }
      };
      createClient.mockReturnValue(mockSupabase);

      // Component to consume context
      let contextValue;
      const Consumer = () => {
        contextValue = React.useContext(AuthContext);
        return null;
      };

      await act(async () => {
        render(
          <AuthProvider>
            <Consumer />
          </AuthProvider>
        );
      });

      await waitFor(() => {
        expect(contextValue.loading).toBe(false);
      });

      // Verify that getSession was called
      expect(mockSupabase.auth.getSession).toHaveBeenCalled();
      
      // Verify that userApi.getProfile was NOT called (the optimization we implemented)
      expect(userApi.getProfile).not.toHaveBeenCalled();
      
      // Verify user is null
      expect(contextValue.user).toBe(null);
    });

    it('should call userApi.getProfile when a Supabase session exists', async () => {
      // Mock Supabase client with valid session
      const mockSession = {
        user: { id: 'test-user-id', email: 'test@example.com' },
        access_token: 'test-token'
      };
      
      // Mock channel for real-time subscriptions
      const mockChannel = {
        on: jest.fn().mockReturnThis(),
        subscribe: jest.fn().mockReturnThis()
      };
      
      const mockSupabase = {
        auth: {
          getSession: jest.fn().mockResolvedValue({
            data: { session: mockSession }
          })
        },
        channel: jest.fn().mockReturnValue(mockChannel),
        removeChannel: jest.fn()
      };
      createClient.mockReturnValue(mockSupabase);

      // Mock successful profile response
      const mockProfile = {
        id: 'test-user-id',
        email: 'test@example.com',
        username: 'testuser',
        is_admin: false
      };
      userApi.getProfile.mockResolvedValue(mockProfile);
      messageApi.getInbox.mockResolvedValue([]);

      // Component to consume context
      let contextValue;
      const Consumer = () => {
        contextValue = React.useContext(AuthContext);
        return null;
      };

      await act(async () => {
        render(
          <AuthProvider>
            <Consumer />
          </AuthProvider>
        );
      });

      await waitFor(() => {
        expect(contextValue.loading).toBe(false);
      });

      // Verify that getSession was called
      expect(mockSupabase.auth.getSession).toHaveBeenCalled();
      
      // Verify that userApi.getProfile WAS called (session exists)
      expect(userApi.getProfile).toHaveBeenCalled();
      
      // Verify user data was set correctly
      expect(contextValue.user).toEqual({ id: 'test-user-id', email: 'test@example.com' });
      expect(contextValue.username).toBe('testuser');
      expect(contextValue.isAdmin).toBe(false);
    });

    it('should handle null Supabase client gracefully (e.g., during SSR)', async () => {
      // Mock createClient returning null (SSR scenario)
      createClient.mockReturnValue(null);

      // Component to consume context
      let contextValue;
      const Consumer = () => {
        contextValue = React.useContext(AuthContext);
        return null;
      };

      await act(async () => {
        render(
          <AuthProvider>
            <Consumer />
          </AuthProvider>
        );
      });

      await waitFor(() => {
        expect(contextValue.loading).toBe(false);
      });

      // Verify that userApi.getProfile was NOT called
      expect(userApi.getProfile).not.toHaveBeenCalled();
      
      // Verify user is null
      expect(contextValue.user).toBe(null);
    });
  });

  describe('Fallback polling optimization', () => {
    it('should not start polling interval when user is not authenticated', async () => {
      jest.useFakeTimers();
      
      // Mock Supabase client with no session
      const mockSupabase = {
        auth: {
          getSession: jest.fn().mockResolvedValue({
            data: { session: null }
          })
        }
      };
      createClient.mockReturnValue(mockSupabase);

      // Component to consume context
      let contextValue;
      const Consumer = () => {
        contextValue = React.useContext(AuthContext);
        return null;
      };

      await act(async () => {
        render(
          <AuthProvider>
            <Consumer />
          </AuthProvider>
        );
      });

      await waitFor(() => {
        expect(contextValue.loading).toBe(false);
      });

      // Clear the mock call count
      userApi.getProfile.mockClear();

      // Advance timers past the polling interval (60 seconds)
      await act(async () => {
        jest.advanceTimersByTime(120000); // 120 seconds
      });

      // Verify that userApi.getProfile was NOT called during polling
      // (because user is not authenticated, polling should be disabled)
      expect(userApi.getProfile).not.toHaveBeenCalled();

      jest.useRealTimers();
    });
  });
});
