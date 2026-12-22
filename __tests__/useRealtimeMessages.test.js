/**
 * @jest-environment jsdom
 */

import { renderHook } from '@testing-library/react';
import { useRealtimeMessages } from '@/app/hooks/useRealtimeMessages';

// Mock the logger
jest.mock('@/lib/logger', () => ({
  debug: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
  info: jest.fn(),
}));

// Mock the Supabase client
const mockSubscribe = jest.fn();
const mockOn = jest.fn(() => ({ on: mockOn, subscribe: mockSubscribe }));
const mockChannel = jest.fn(() => ({ on: mockOn, subscribe: mockSubscribe }));
const mockRemoveChannel = jest.fn();

jest.mock('@/lib/supabase/client', () => ({
  createClient: jest.fn(() => ({
    channel: mockChannel,
    removeChannel: mockRemoveChannel,
  })),
}));

describe('useRealtimeMessages', () => {
  const mockUserId = 'user-123';
  
  beforeEach(() => {
    jest.clearAllMocks();
    // Reset the mock chain
    mockOn.mockImplementation(() => ({ on: mockOn, subscribe: mockSubscribe }));
    mockSubscribe.mockImplementation((callback) => {
      callback('SUBSCRIBED');
      return { unsubscribe: jest.fn() };
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should not subscribe when userId is not provided', () => {
    renderHook(() => 
      useRealtimeMessages({
        userId: null,
        onNewMessage: jest.fn(),
        onMessageUpdate: jest.fn(),
        onMessageDelete: jest.fn(),
      })
    );

    expect(mockChannel).not.toHaveBeenCalled();
  });

  it('should subscribe to message channel when userId is provided', () => {
    const onNewMessage = jest.fn();
    const onMessageUpdate = jest.fn();
    const onMessageDelete = jest.fn();

    renderHook(() => 
      useRealtimeMessages({
        userId: mockUserId,
        onNewMessage,
        onMessageUpdate,
        onMessageDelete,
      })
    );

    expect(mockChannel).toHaveBeenCalledWith(`messages:user:${mockUserId}`);
    expect(mockOn).toHaveBeenCalled();
    expect(mockSubscribe).toHaveBeenCalled();
  });

  it('should cleanup subscription on unmount', () => {
    const { unmount } = renderHook(() => 
      useRealtimeMessages({
        userId: mockUserId,
        onNewMessage: jest.fn(),
        onMessageUpdate: jest.fn(),
        onMessageDelete: jest.fn(),
      })
    );

    unmount();

    expect(mockRemoveChannel).toHaveBeenCalled();
  });

  it('should setup multiple postgres_changes listeners', () => {
    renderHook(() => 
      useRealtimeMessages({
        userId: mockUserId,
        onNewMessage: jest.fn(),
        onMessageUpdate: jest.fn(),
        onMessageDelete: jest.fn(),
      })
    );

    // Should set up listeners for INSERT (x2), UPDATE (x2), DELETE (x2)
    // Total of 6 .on() calls for different events
    expect(mockOn).toHaveBeenCalledTimes(6);
    
    // Verify INSERT listener
    expect(mockOn).toHaveBeenCalledWith(
      'postgres_changes',
      expect.objectContaining({
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
      }),
      expect.any(Function)
    );
    
    // Verify UPDATE listener
    expect(mockOn).toHaveBeenCalledWith(
      'postgres_changes',
      expect.objectContaining({
        event: 'UPDATE',
        schema: 'public',
        table: 'messages',
      }),
      expect.any(Function)
    );
    
    // Verify DELETE listener
    expect(mockOn).toHaveBeenCalledWith(
      'postgres_changes',
      expect.objectContaining({
        event: 'DELETE',
        schema: 'public',
        table: 'messages',
      }),
      expect.any(Function)
    );
  });

  it('should resubscribe when userId changes', () => {
    const { rerender } = renderHook(
      ({ userId }) => useRealtimeMessages({
        userId,
        onNewMessage: jest.fn(),
        onMessageUpdate: jest.fn(),
        onMessageDelete: jest.fn(),
      }),
      { initialProps: { userId: mockUserId } }
    );

    expect(mockChannel).toHaveBeenCalledTimes(1);

    // Change userId
    rerender({ userId: 'user-456' });

    // Should have unsubscribed from old channel
    expect(mockRemoveChannel).toHaveBeenCalled();
    // Should have subscribed to new channel
    expect(mockChannel).toHaveBeenCalledWith('messages:user:user-456');
  });

  it('should NOT resubscribe when callbacks change', () => {
    const { rerender } = renderHook(
      ({ onNewMessage, onMessageUpdate, onMessageDelete }) => useRealtimeMessages({
        userId: mockUserId,
        onNewMessage,
        onMessageUpdate,
        onMessageDelete,
      }),
      { 
        initialProps: { 
          onNewMessage: jest.fn(), 
          onMessageUpdate: jest.fn(), 
          onMessageDelete: jest.fn() 
        } 
      }
    );

    expect(mockChannel).toHaveBeenCalledTimes(1);
    const initialRemoveChannelCalls = mockRemoveChannel.mock.calls.length;

    // Change all callbacks (simulating a re-render with new function references)
    rerender({ 
      onNewMessage: jest.fn(), 
      onMessageUpdate: jest.fn(), 
      onMessageDelete: jest.fn() 
    });

    // Should NOT have unsubscribed and resubscribed - subscription should remain stable
    expect(mockChannel).toHaveBeenCalledTimes(1);
    expect(mockRemoveChannel.mock.calls.length).toBe(initialRemoveChannelCalls);
  });

  it('should return isConnected true when subscribed', () => {
    const { result } = renderHook(() => 
      useRealtimeMessages({
        userId: mockUserId,
        onNewMessage: jest.fn(),
        onMessageUpdate: jest.fn(),
        onMessageDelete: jest.fn(),
      })
    );

    expect(result.current.isConnected).toBe(true);
    expect(result.current.error).toBe(null);
  });

  it('should return error when channel fails', () => {
    mockSubscribe.mockImplementation((callback) => {
      callback('CHANNEL_ERROR');
      return { unsubscribe: jest.fn() };
    });

    const { result } = renderHook(() => 
      useRealtimeMessages({
        userId: mockUserId,
        onNewMessage: jest.fn(),
        onMessageUpdate: jest.fn(),
        onMessageDelete: jest.fn(),
      })
    );

    expect(result.current.isConnected).toBe(false);
    expect(result.current.error).toBeInstanceOf(Error);
  });

  it('should invoke onNewMessage for INSERT payloads where user is recipient', () => {
    const handlers = {};
    mockOn.mockImplementation((event, config, handler) => {
      // Store handlers by filter for testing
      if (config.event === 'INSERT') {
        handlers[`INSERT:${config.filter}`] = handler;
      }
      return { on: mockOn, subscribe: mockSubscribe };
    });

    const onNewMessage = jest.fn();
    renderHook(() => 
      useRealtimeMessages({
        userId: mockUserId,
        onNewMessage,
        onMessageUpdate: jest.fn(),
        onMessageDelete: jest.fn(),
      })
    );

    // Simulate INSERT event for recipient filter
    const payload = { new: { id: 'msg-1', sender_id: 'other-user', recipient_id: mockUserId } };
    handlers[`INSERT:recipient_id=eq.${mockUserId}`](payload);

    expect(onNewMessage).toHaveBeenCalledWith(payload.new);
  });

  it('should invoke onNewMessage for INSERT payloads where user is sender (cross-device sync)', () => {
    const handlers = {};
    mockOn.mockImplementation((event, config, handler) => {
      if (config.event === 'INSERT') {
        handlers[`INSERT:${config.filter}`] = handler;
      }
      return { on: mockOn, subscribe: mockSubscribe };
    });

    const onNewMessage = jest.fn();
    renderHook(() => 
      useRealtimeMessages({
        userId: mockUserId,
        onNewMessage,
        onMessageUpdate: jest.fn(),
        onMessageDelete: jest.fn(),
      })
    );

    // Simulate INSERT event for sender filter (cross-device sync)
    const payload = { new: { id: 'msg-2', sender_id: mockUserId, recipient_id: 'other-user' } };
    handlers[`INSERT:sender_id=eq.${mockUserId}`](payload);

    expect(onNewMessage).toHaveBeenCalledWith(payload.new);
  });

  it('should NOT double-invoke onNewMessage for self-messages', () => {
    const handlers = {};
    mockOn.mockImplementation((event, config, handler) => {
      if (config.event === 'INSERT') {
        handlers[`INSERT:${config.filter}`] = handler;
      }
      return { on: mockOn, subscribe: mockSubscribe };
    });

    const onNewMessage = jest.fn();
    renderHook(() => 
      useRealtimeMessages({
        userId: mockUserId,
        onNewMessage,
        onMessageUpdate: jest.fn(),
        onMessageDelete: jest.fn(),
      })
    );

    // Simulate self-message (sender === recipient === userId)
    const selfMessagePayload = { new: { id: 'msg-self', sender_id: mockUserId, recipient_id: mockUserId } };
    
    // Call both handlers (Supabase would emit to both filters)
    handlers[`INSERT:recipient_id=eq.${mockUserId}`](selfMessagePayload);
    handlers[`INSERT:sender_id=eq.${mockUserId}`](selfMessagePayload);

    // Should only be called once (recipient handler), not twice
    expect(onNewMessage).toHaveBeenCalledTimes(1);
  });
});
