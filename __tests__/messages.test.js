/**
 * @jest-environment node
 */

import { MessageService } from '@/lib/api/services/messages';
import { userService } from '@/lib/api/services/users';

// Mock the logger to avoid console output during tests
jest.mock('@/lib/logger', () => ({
  warn: jest.fn(),
  error: jest.fn(),
  info: jest.fn(),
  debug: jest.fn(),
}));

// Mock the Supabase server client
jest.mock('@/lib/supabase/server', () => ({
  createClient: jest.fn(),
}));

// Mock the userService
jest.mock('@/lib/api/services/users', () => ({
  userService: {
    getByUsername: jest.fn(),
  },
}));

describe('MessageService', () => {
  let messageService;
  let mockSupabase;

  beforeEach(() => {
    messageService = new MessageService();
    
    // Create a mock Supabase client
    mockSupabase = {
      from: jest.fn(() => mockSupabase),
      select: jest.fn(() => mockSupabase),
      eq: jest.fn(() => mockSupabase),
      single: jest.fn(),
      insert: jest.fn(() => mockSupabase),
    };
    
    // Mock getSupabaseClient to return our mock
    messageService.getSupabaseClient = jest.fn().mockResolvedValue(mockSupabase);
    
    // Reset userService mock
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('send', () => {
    it('should throw error when sending message to yourself', async () => {
      const senderId = 'user-123';
      const recipientUsername = 'testuser';
      const subject = 'Test Subject';
      const body = 'Test body message';

      // Mock recipient lookup - return the same ID as sender
      userService.getByUsername.mockResolvedValueOnce({ id: senderId, username: recipientUsername });

      await expect(
        messageService.send(senderId, recipientUsername, subject, body)
      ).rejects.toThrow('You cannot send messages to yourself');
    });

    it('should allow sending message to a different user', async () => {
      const senderId = 'user-123';
      const recipientId = 'user-456';
      const recipientUsername = 'otheruser';
      const subject = 'Test Subject';
      const body = 'Test body message';

      // Mock recipient lookup - return different ID
      userService.getByUsername.mockResolvedValueOnce({ id: recipientId, username: recipientUsername });

      // Mock message insert
      const mockMessage = {
        id: 'message-789',
        sender_id: senderId,
        recipient_id: recipientId,
        subject: subject,
        body: body,
        is_read: false,
      };
      mockSupabase.single.mockResolvedValueOnce({
        data: mockMessage,
        error: null,
      });

      const result = await messageService.send(senderId, recipientUsername, subject, body);

      expect(result).toEqual(mockMessage);
      expect(userService.getByUsername).toHaveBeenCalledWith(recipientUsername);
      expect(mockSupabase.from).toHaveBeenCalledWith('messages');
    });

    it('should throw error when recipient not found', async () => {
      const senderId = 'user-123';
      const recipientUsername = 'nonexistent';
      const subject = 'Test Subject';
      const body = 'Test body message';

      // Mock recipient lookup - not found
      userService.getByUsername.mockResolvedValueOnce(null);

      await expect(
        messageService.send(senderId, recipientUsername, subject, body)
      ).rejects.toThrow('Recipient not found');
    });

    it('should throw error when subject is missing', async () => {
      const senderId = 'user-123';
      const recipientUsername = 'otheruser';
      const subject = '';
      const body = 'Test body message';

      await expect(
        messageService.send(senderId, recipientUsername, subject, body)
      ).rejects.toThrow('Missing required fields: subject');
    });

    it('should throw error when body is missing', async () => {
      const senderId = 'user-123';
      const recipientUsername = 'otheruser';
      const subject = 'Test Subject';
      const body = '';

      await expect(
        messageService.send(senderId, recipientUsername, subject, body)
      ).rejects.toThrow('Missing required fields: body');
    });
  });
});
