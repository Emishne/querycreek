"use client";
import { useState, useEffect, useCallback, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { messageApi } from "@/lib/api/frontend";
import { Button, Card, CardContent, Container, Badge, Textarea } from "@/components/ui";
import { useAuth } from "../../hooks/useAuth";
import { useRealtimeMessages } from "../../hooks/useRealtimeMessages";
import ProtectedRoute from "../../components/Auth/ProtectedRoute";
import NavBar from "../../components/Navigation/NavBar";
import Footer from "../../components/Footer";
import LoadingSpinner from "../../components/Common/LoadingSpinner";
import logger from '@/lib/logger';
import { formatDateTime } from "@/lib/utils/dateUtils";

function MessageDetailContent() {
  const { user, unreadCount, refreshUnreadCount } = useAuth();
  const params = useParams();
  const router = useRouter();
  const messageId = params.messageId;
  
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState(null);
  const [conversationMessages, setConversationMessages] = useState([]);
  const [error, setError] = useState("");
  const [replyText, setReplyText] = useState("");
  const [sendingReply, setSendingReply] = useState(false);
  
  // Track if we've already marked the thread as read to avoid duplicate calls
  const hasMarkedAsReadRef = useRef(false);

  // Track the other user's ID for filtering real-time messages
  const otherUserId = message 
    ? (message.sender_id === user?.id ? message.recipient_id : message.sender_id) 
    : null;

  // Real-time message handlers
  const handleNewMessage = useCallback((newMessage) => {
    // Only add if it's part of this conversation (between current user and the other user)
    if (!otherUserId || !user?.id) return;
    
    const isPartOfConversation = 
      (newMessage.sender_id === user.id && newMessage.recipient_id === otherUserId) ||
      (newMessage.sender_id === otherUserId && newMessage.recipient_id === user.id);
    
    if (isPartOfConversation) {
      // Enrich real-time payload with usernames so UI matches fetched messages
      // Real-time payloads don't include joined table fields like sender_username
      const enrichedMessage = { ...newMessage };

      // Derive usernames from the initial message data
      const currentUserUsername = message
        ? (message.sender_id === user.id ? message.sender_username : message.recipient_username)
        : null;
      const otherUserUsername = message
        ? (message.sender_id === user.id ? message.recipient_username : message.sender_username)
        : null;

      // Enrich with usernames if missing
      if (!enrichedMessage.sender_username || !enrichedMessage.recipient_username) {
        if (newMessage.sender_id === user.id) {
          // Current user is the sender
          enrichedMessage.sender_username = enrichedMessage.sender_username || currentUserUsername;
          enrichedMessage.recipient_username = enrichedMessage.recipient_username || otherUserUsername;
        } else {
          // Current user is the recipient
          enrichedMessage.sender_username = enrichedMessage.sender_username || otherUserUsername;
          enrichedMessage.recipient_username = enrichedMessage.recipient_username || currentUserUsername;
        }
      }

      logger.debug("Message detail: New message received via WebSocket", { messageId: enrichedMessage.id });
      setConversationMessages((prev) => {
        // Avoid duplicates
        if (prev.some(m => m.id === enrichedMessage.id)) {
          return prev;
        }
        // Insert in correct position based on created_at (messages are sorted chronologically)
        // New messages are typically the most recent, so start from the end for efficiency
        const newMessageTime = new Date(enrichedMessage.created_at).getTime();
        const insertIndex = prev.findIndex(m => 
          new Date(m.created_at).getTime() > newMessageTime
        );
        if (insertIndex === -1) {
          // Message is newest, append to end
          return [...prev, enrichedMessage];
        }
        // Insert at the correct position
        const newArray = [...prev];
        newArray.splice(insertIndex, 0, enrichedMessage);
        return newArray;
      });
    }
  }, [user?.id, otherUserId, message]);

  const handleMessageUpdate = useCallback((updatedMessage) => {
    logger.debug("Message detail: Message updated via WebSocket", { messageId: updatedMessage.id });
    setConversationMessages((prev) =>
      prev.map((m) => (m.id === updatedMessage.id ? { ...m, ...updatedMessage } : m))
    );
    // Also update the main message if it's the one being viewed
    if (updatedMessage.id === messageId) {
      setMessage((prev) => prev ? { ...prev, ...updatedMessage } : prev);
    }
  }, [messageId]);

  const handleMessageDelete = useCallback((deletedMessage) => {
    logger.debug("Message detail: Message deleted via WebSocket", { messageId: deletedMessage.id });
    setConversationMessages((prev) => prev.filter((m) => m.id !== deletedMessage.id));
  }, []);

  // Subscribe to real-time message updates via WebSocket
  useRealtimeMessages({
    userId: user?.id,
    onNewMessage: handleNewMessage,
    onMessageUpdate: handleMessageUpdate,
    onMessageDelete: handleMessageDelete,
  });

  // Wrap fetchConversationMessages in useCallback
  const fetchConversationMessages = useCallback(async (senderId, recipientId) => {
    try {
      // Fetch both inbox and sent messages to get complete conversation
      const [inboxMessages, sentMessages] = await Promise.all([
        messageApi.getInbox(),
        messageApi.getSent()
      ]);
      
      const allMessages = [...inboxMessages, ...sentMessages];
      
      // Filter messages between these two users
      const conversationMsgs = allMessages.filter(msg => 
        (msg.sender_id === senderId && msg.recipient_id === recipientId) ||
        (msg.sender_id === recipientId && msg.recipient_id === senderId)
      ).sort((a, b) => new Date(a.created_at) - new Date(b.created_at));

      setConversationMessages(conversationMsgs);
      return conversationMsgs;
    } catch (error) {
      logger.error("Error fetching conversation messages:", error);
      return [];
    }
  }, []);

  // Wrap fetchMessage in useCallback
  const fetchMessage = useCallback(async (userId) => {
    if (!userId || !messageId) return;

    try {
      setLoading(true);
      const data = await messageApi.getById(messageId);

      // Check if user has access to this message
      if (data.sender_id !== userId && data.recipient_id !== userId) {
        setError("You don't have permission to view this message");
        return;
      }

      // Determine the other user in this conversation
      const otherUserId = data.sender_id === userId ? data.recipient_id : data.sender_id;

      setMessage(data);

      // Fetch all messages in this conversation
      const conversationMsgs = await fetchConversationMessages(data.sender_id, data.recipient_id);

      // Mark ALL unread messages in the thread as read (not just this one)
      // Only do this once per conversation view to avoid duplicate API calls
      if (!hasMarkedAsReadRef.current) {
        const hasUnreadMessages = conversationMsgs.some(
          msg => msg.recipient_id === userId && !msg.is_read
        );
        
        if (hasUnreadMessages) {
          try {
            await messageApi.markThreadAsRead(messageId, otherUserId);
            hasMarkedAsReadRef.current = true;
            
            // Update local state to reflect all messages as read
            setConversationMessages(prev => 
              prev.map(msg => 
                msg.recipient_id === userId 
                  ? { ...msg, is_read: true }
                  : msg
              )
            );
            
            // Refresh the global unread count
            refreshUnreadCount();
          } catch (markError) {
            logger.error("Error marking thread as read:", markError);
            // Reset ref so we can retry on next render/navigation
            hasMarkedAsReadRef.current = false;
          }
        }
      }

    } catch (error) {
      logger.error("Error:", error);
      setError(error.message || "Failed to load message");
    } finally {
      setLoading(false);
    }
  }, [messageId, fetchConversationMessages, refreshUnreadCount]);

  useEffect(() => {
    if (user?.id) {
      // Reset the mark-as-read flag when messageId changes
      hasMarkedAsReadRef.current = false;
      fetchMessage(user.id);
    }
  }, [messageId, user?.id, fetchMessage]);

  async function handleInlineReply() {
    if (!message || !replyText.trim() || sendingReply) return;
    
    setSendingReply(true);
    
    try {
      const recipientUsername = message.sender_id === user.id 
        ? message.recipient_username 
        : message.sender_username;
      
      await messageApi.send(
        recipientUsername,
        `Re: ${message.subject}`,
        replyText.trim()
      );

      // Clear the reply text
      setReplyText("");
      
      // Refresh the conversation to show the new message
      await fetchConversationMessages(message.sender_id, message.recipient_id);
      
    } catch (error) {
      logger.error("Error sending reply:", error);
      alert(error.message || "Failed to send reply. Please try again.");
    } finally {
      setSendingReply(false);
    }
  }

  async function handleReply() {
    if (!message) return;
    
    const recipientUsername = message.sender_id === user.id 
      ? message.recipient_username 
      : message.sender_username;
    
    router.push(`/messages/compose?to=${recipientUsername}&subject=Re: ${message.subject}`);
  }


  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <NavBar user={user} unreadCount={unreadCount} />
        <LoadingSpinner />
      </div>
    );
  }

  if (error || !message) {
    return (
      <div className="min-h-screen bg-background">
        <NavBar user={user} unreadCount={unreadCount} />
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-foreground mb-4">
              {error || "Message not found"}
            </h1>
            <Button asChild>
              <Link href="/messages">Back to Messages</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const isReceived = message.recipient_id === user.id;
  const otherUser = isReceived ? message.sender_username : message.recipient_username;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <NavBar user={user} unreadCount={unreadCount} />

      <main className="flex-1">
        <Container size="md" className="py-8">
          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center justify-between">
              <div>
                <Link
                  href="/messages"
                  className="text-primary hover:text-primary/80 text-sm font-medium mb-4 inline-block"
                >
                  ← Back to Messages
                </Link>
                <h1 className="text-2xl font-bold text-foreground mb-2">{message.subject}</h1>
              </div>
              <div className="flex space-x-3">
                <Button variant="outline" onClick={handleReply}>
                  Reply
                </Button>
                <Button asChild>
                  <Link href="/messages/compose">New Message</Link>
                </Button>
              </div>
            </div>
          </div>

          {/* Conversation Messages */}
          <div className="space-y-4">
            {conversationMessages.length === 0 ? (
              <Card>
                <CardContent className="p-12 text-center">
                  <div className="w-12 h-12 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                    <span className="text-muted-foreground text-xl">💬</span>
                  </div>
                  <h3 className="text-lg font-medium text-foreground mb-2">No messages found</h3>
                  <p className="text-muted-foreground">This conversation appears to be empty.</p>
                </CardContent>
              </Card>
            ) : (
              conversationMessages.map((msg) => {
                const isFromCurrentUser = msg.sender_id === user.id;
                
                return (
                  <Card key={msg.id} className={`hover:shadow-md transition-shadow ${
                  isFromCurrentUser ? 'ml-8' : 'mr-8'
                }`}>
                  <CardContent className="p-6">
                    <div className="flex items-start space-x-4">
                      {/* User Avatar */}
                      <div className="flex-shrink-0">
                        <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                          isFromCurrentUser 
                            ? 'bg-green-100 dark:bg-green-900/30' 
                            : 'bg-primary/10'
                        }`}>
                          <span className={`font-semibold text-sm ${
                            isFromCurrentUser 
                              ? 'text-green-700 dark:text-green-400' 
                              : 'text-primary'
                          }`}>
                            {(isFromCurrentUser ? msg.sender_username : msg.sender_username)?.substring(0, 2).toUpperCase() || "U"}
                          </span>
                        </div>
                      </div>
                      
                      {/* Message Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center space-x-3">
                            <h3 className="text-lg font-medium text-foreground">
                              {msg.sender_username || 'Unknown User'}
                            </h3>
                            {!isFromCurrentUser && !msg.is_read && (
                              <Badge variant="secondary">New</Badge>
                            )}
                          </div>
                          <span className="text-sm text-muted-foreground">
                            {formatDateTime(msg.created_at)}
                          </span>
                        </div>
                        
                        <div className="mb-4">
                          <p className="text-foreground leading-relaxed whitespace-pre-wrap">
                            {msg.message_text}
                          </p>
                        </div>
                        
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-4">
                            {!isFromCurrentUser && (
                              <button 
                                onClick={() => {
                                  const replyForm = document.querySelector('textarea');
                                  if (replyForm) {
                                    replyForm.scrollIntoView({ behavior: 'smooth' });
                                    replyForm.focus();
                                  }
                                }}
                                className="text-primary hover:text-primary/80 text-sm font-medium flex items-center space-x-1"
                              >
                                <span>↩️</span>
                                <span>Reply</span>
                              </button>
                            )}
                          </div>
                          <Badge variant={isFromCurrentUser ? "outline" : "secondary"} className={
                            isFromCurrentUser 
                              ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 border-green-200' 
                              : 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 border-blue-200'
                          }>
                            {isFromCurrentUser ? 'Sent' : 'Received'}
                          </Badge>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>

        {/* Inline Reply Form */}
        <Card className="mt-8">
          <CardContent className="p-6">
            <div className="mb-4">
              <h3 className="text-lg font-medium text-foreground mb-2">Reply to {otherUser}</h3>
              <p className="text-sm text-muted-foreground">Your message will appear below in the conversation</p>
            </div>
            
            <div className="space-y-4">
              <div>
                <Textarea
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Type your reply here..."
                  rows={4}
                  disabled={sendingReply}
                />
              </div>
              
              <div className="flex items-center justify-between">
                <div className="flex space-x-3">
                  <Button
                    onClick={handleInlineReply}
                    disabled={!replyText.trim() || sendingReply}
                  >
                    {sendingReply ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary-foreground mr-2"></div>
                        Sending...
                      </>
                    ) : (
                      <>📤 Send Reply</>
                    )}
                  </Button>
                  
                  <Button variant="outline" asChild>
                    <Link href="/messages/compose">New Message</Link>
                  </Button>
                </div>
                
                <div className="text-sm text-muted-foreground">
                  {replyText.length}/1000 characters
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
        </Container>
      </main>
      
      <Footer />
    </div>
  );
}

export default function MessageDetailPage() {
  return (
    <ProtectedRoute>
      <MessageDetailContent />
    </ProtectedRoute>
  );
}
