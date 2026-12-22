"use client";
import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { messageApi, userApi } from "@/lib/api/frontend";
import { Button, Card, CardContent, Container, Badge } from "@/components/ui";
import { useAuth } from "../hooks/useAuth";
import { useRealtimeMessages } from "../hooks/useRealtimeMessages";
import ProtectedRoute from "../components/Auth/ProtectedRoute";
import NavBar from "../components/Navigation/NavBar";
import Footer from "../components/Footer";
import logger from '@/lib/logger';
import { formatMessageDate } from '@/lib/utils';

export default function MessagesPage() {
  return (
    <ProtectedRoute>
      <MessagesContent />
    </ProtectedRoute>
  );
}

function MessagesContent() {
  const { user, unreadCount } = useAuth();
  const [receivedMessages, setReceivedMessages] = useState([]);
  const [sentMessages, setSentMessages] = useState([]);
  const [loading, setLoading] = useState(true);

  // Wrap fetchMessages in useCallback to use in effects
  const fetchMessages = useCallback(async () => {
    // Check user?.id instead of user to match effect dependencies
    if (!user?.id) return;

    try {
      // Fetch current username first
      const currentUserProfile = await userApi.getProfile();
      const currentUsername = currentUserProfile?.username || 'Unknown';

      // Fetch both inbox and sent messages via API
      const [inboxMessages, sentMsgs] = await Promise.all([
        messageApi.getInbox(),
        messageApi.getSent()
      ]);
      
      // Map received messages with usernames
      // Use sender_username from backend (enriched via RPC function to bypass RLS)
      const received = inboxMessages.map(m => ({
        ...m,
        sender_username: m.sender_username || 'Unknown',
        recipient_username: currentUsername
      }));
      
      // Map sent messages with usernames
      // Use recipient_username from backend (enriched via RPC function to bypass RLS)
      const sent = sentMsgs.map(m => ({
        ...m,
        sender_username: currentUsername,
        recipient_username: m.recipient_username || 'Unknown'
      }));
      
      setReceivedMessages(received);
      setSentMessages(sent);
    } catch (error) {
      logger.error("Error fetching messages:", error);
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  // Real-time message handlers
  const handleNewMessage = useCallback(() => {
    // Refetch all messages to get proper username data from the server
    // Real-time payloads don't include joined table data like sender_username
    logger.debug("Messages page: New message received via WebSocket, refetching");
    fetchMessages();
  }, [fetchMessages]);

  const handleMessageUpdate = useCallback((updatedMessage) => {
    logger.debug("Messages page: Message updated via WebSocket", { messageId: updatedMessage.id });
    // Update in received messages
    setReceivedMessages((prev) =>
      prev.map((m) => (m.id === updatedMessage.id ? { ...m, ...updatedMessage } : m))
    );
    // Update in sent messages
    setSentMessages((prev) =>
      prev.map((m) => (m.id === updatedMessage.id ? { ...m, ...updatedMessage } : m))
    );
  }, []);

  const handleMessageDelete = useCallback((deletedMessage) => {
    logger.debug("Messages page: Message deleted via WebSocket", { messageId: deletedMessage.id });
    // Remove from received messages
    setReceivedMessages((prev) => prev.filter((m) => m.id !== deletedMessage.id));
    // Remove from sent messages
    setSentMessages((prev) => prev.filter((m) => m.id !== deletedMessage.id));
  }, []);

  // Subscribe to real-time message updates via WebSocket
  useRealtimeMessages({
    userId: user?.id,
    onNewMessage: handleNewMessage,
    onMessageUpdate: handleMessageUpdate,
    onMessageDelete: handleMessageDelete,
  });

  // Group messages by conversation threads
  const conversationThreads = React.useMemo(() => {
    if (!user) {
      return [];
    }
    
    const allMessages = [...receivedMessages, ...sentMessages];
    const threadMap = new Map();
    
    allMessages.forEach(message => {
      const users = [message.sender_id, message.recipient_id].sort();
      const threadKey = `${users[0]}-${users[1]}`;
      
      if (!threadMap.has(threadKey)) {
        threadMap.set(threadKey, {
          id: threadKey,
          messages: [],
          otherUser: null,
          otherUserId: null,
          lastMessageDate: null,
          originalSubject: null,
          unreadCount: 0
        });
      }
      
      const thread = threadMap.get(threadKey);
      thread.messages.push(message);
      
      if (!thread.lastMessageDate || new Date(message.created_at) > new Date(thread.lastMessageDate)) {
        thread.lastMessageDate = message.created_at;
      }
      
      if (!thread.otherUser) {
        if (message.sender_id === user.id) {
          thread.otherUserId = message.recipient_id;
          thread.otherUser = message.recipient_username;
        } else {
          thread.otherUserId = message.sender_id;
          thread.otherUser = message.sender_username;
        }
      }
      
      if (message.recipient_id === user.id && !message.is_read) {
        thread.unreadCount++;
      }
    });
    
    threadMap.forEach(thread => {
      if (thread.messages.length > 0) {
        const sortedMessages = thread.messages.sort((a, b) => 
          new Date(a.created_at) - new Date(b.created_at)
        );
        thread.originalSubject = sortedMessages[0].subject;
      }
    });
    
    return Array.from(threadMap.values()).sort((a, b) => 
      new Date(b.lastMessageDate) - new Date(a.lastMessageDate)
    );
  }, [receivedMessages, sentMessages, user]);

  useEffect(() => {
    if (user?.id) {
      fetchMessages();
    }
  }, [user?.id, fetchMessages]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <NavBar user={user} unreadCount={unreadCount} />
        <div className="flex items-center justify-center" style={{ minHeight: 'var(--content-min-height)' }}>
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <NavBar user={user} unreadCount={unreadCount} />

      <main className="flex-1">
        <Container size="md" className="py-8">
          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-foreground mb-2">Messages</h1>
                <p className="text-muted-foreground">
                  {unreadCount > 0 && (
                    <span className="text-primary font-medium">
                      {unreadCount} unread message{unreadCount !== 1 ? 's' : ''}
                    </span>
                  )}
                  {unreadCount === 0 && "No unread messages"}
                </p>
              </div>
              <Button asChild>
                <Link href="/messages/compose">Compose</Link>
              </Button>
            </div>
          </div>

          {/* Messages List */}
          <div className="space-y-4">
            {conversationThreads.length === 0 ? (
              <Card>
                <CardContent className="p-12 text-center">
                  <div className="w-12 h-12 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                    <span className="text-muted-foreground text-xl">💬</span>
                  </div>
                  <h3 className="text-lg font-medium text-foreground mb-2">
                    No conversations yet
                  </h3>
                  <p className="text-muted-foreground mb-4">
                    {`You haven't started any conversations yet.`}
                  </p>
                  <Button asChild>
                    <Link href="/messages/compose">Start a Conversation</Link>
                  </Button>
                </CardContent>
              </Card>
            ) : (
              conversationThreads.map((thread) => (
                <Card key={thread.id} className={`hover:shadow-md transition-shadow ${
                  thread.unreadCount > 0 
                    ? 'bg-primary/5 border-primary/20 ring-2 ring-primary/10' 
                    : ''
                }`}>
                  <Link
                    href={`/messages/${thread.messages[thread.messages.length - 1].id}`}
                    className="block p-6"
                  >
                    <div className="flex items-start space-x-4">
                      {/* User Avatar */}
                      <div className="flex-shrink-0">
                        <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                          <span className="text-primary font-semibold text-sm">
                            {thread.otherUser?.substring(0, 2).toUpperCase() || "U"}
                          </span>
                        </div>
                      </div>
                      
                      {/* Thread Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center space-x-3">
                            <h3 className={`text-lg ${
                              thread.unreadCount > 0 
                                ? 'font-bold text-foreground' 
                                : 'font-medium text-foreground'
                            }`}>
                              {thread.originalSubject}
                            </h3>
                            {thread.unreadCount > 0 && (
                              <Badge variant="secondary">
                                {thread.unreadCount} new
                              </Badge>
                            )}
                          </div>
                          <span className="text-sm text-muted-foreground">
                            {formatMessageDate(thread.lastMessageDate)}
                          </span>
                        </div>
                        
                        <div className="mb-3">
                          <p className="text-sm text-muted-foreground">
                            Conversation with: {thread.otherUser || 'Unknown User'}
                          </p>
                        </div>
                        
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-4">
                            <span className="text-sm text-muted-foreground">
                              {thread.messages.length} message{thread.messages.length !== 1 ? 's' : ''}
                            </span>
                          </div>
                          <span className="text-muted-foreground text-sm">
                            →
                          </span>
                        </div>
                      </div>
                    </div>
                  </Link>
                </Card>
              ))
            )}
          </div>
        </Container>
      </main>
      
      <Footer />
    </div>
  );
}
