"use client";
import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import logger from "@/lib/logger";

/**
 * Custom hook for real-time message subscriptions via Supabase WebSocket
 * 
 * @param {Object} options - Hook options
 * @param {string} options.userId - Current user ID to filter messages for
 * @param {Function} options.onNewMessage - Callback when a new message is received
 * @param {Function} options.onMessageUpdate - Callback when a message is updated (e.g., marked as read)
 * @param {Function} options.onMessageDelete - Callback when a message is deleted
 * @returns {Object} - { isConnected, error }
 */
export function useRealtimeMessages({
  userId,
  onNewMessage,
  onMessageUpdate,
  onMessageDelete,
}) {
  const channelRef = useRef(null);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState(null);
  
  // Use refs to store callbacks so they can be updated without re-subscribing
  // This prevents infinite re-render loops when callbacks change identity
  const onNewMessageRef = useRef(onNewMessage);
  const onMessageUpdateRef = useRef(onMessageUpdate);
  const onMessageDeleteRef = useRef(onMessageDelete);
  
  // Keep refs in sync with latest callbacks
  useEffect(() => {
    onNewMessageRef.current = onNewMessage;
  }, [onNewMessage]);
  
  useEffect(() => {
    onMessageUpdateRef.current = onMessageUpdate;
  }, [onMessageUpdate]);
  
  useEffect(() => {
    onMessageDeleteRef.current = onMessageDelete;
  }, [onMessageDelete]);

  useEffect(() => {
    // Don't subscribe if no userId
    if (!userId) {
      return;
    }

    const supabase = createClient();
    
    // Don't subscribe if Supabase client isn't available (e.g., during SSR)
    if (!supabase) {
      logger.debug("Real-time: Supabase client not available, skipping subscription");
      return;
    }

    // Create a channel for messages table subscriptions
    // Using filter to only receive events for messages involving this user
    const channelName = `messages:user:${userId}`;
    
    // Handler functions that use refs to access latest callbacks
    const handleInsert = (payload) => {
      // Notify for new messages where user is sender or recipient
      // This enables cross-device sync for sent messages
      if (
        payload.new?.recipient_id === userId ||
        payload.new?.sender_id === userId
      ) {
        logger.debug("Real-time: New message received", { messageId: payload.new?.id });
        onNewMessageRef.current?.(payload.new);
      }
    };

    const handleUpdate = (payload) => {
      // Notify for messages where user is sender or recipient
      if (
        payload.new?.sender_id === userId ||
        payload.new?.recipient_id === userId
      ) {
        logger.debug("Real-time: Message updated", { messageId: payload.new?.id });
        onMessageUpdateRef.current?.(payload.new);
      }
    };

    const handleDelete = (payload) => {
      // Supabase Realtime DELETE payloads may only include the primary key
      // unless the table has REPLICA IDENTITY FULL configured.
      // Since we already filter by sender_id/recipient_id in the subscription,
      // we can safely invoke the callback if we have a valid id.
      const deletedMessage = payload?.old;

      if (!deletedMessage || !deletedMessage.id) {
        logger.warn("Real-time: Received DELETE payload without old record or id", {
          payload,
        });
        return;
      }

      logger.debug("Real-time: Message deleted", { messageId: deletedMessage.id });
      onMessageDeleteRef.current?.(deletedMessage);
    };
    
    const channel = supabase
      .channel(channelName)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `recipient_id=eq.${userId}`,
        },
        handleInsert
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `sender_id=eq.${userId}`,
        },
        (payload) => {
          // Avoid double-processing self-messages that match both sender and recipient filters
          if (payload.new?.sender_id === payload.new?.recipient_id) {
            return;
          }
          handleInsert(payload);
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "messages",
          filter: `recipient_id=eq.${userId}`,
        },
        handleUpdate
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "messages",
          filter: `sender_id=eq.${userId}`,
        },
        (payload) => {
          // Avoid double-processing self-messages that match both sender and recipient filters
          if (payload.new?.sender_id === payload.new?.recipient_id) {
            return;
          }
          handleUpdate(payload);
        }
      )
      .on(
        "postgres_changes",
        {
          event: "DELETE",
          schema: "public",
          table: "messages",
          filter: `recipient_id=eq.${userId}`,
        },
        handleDelete
      )
      .on(
        "postgres_changes",
        {
          event: "DELETE",
          schema: "public",
          table: "messages",
          filter: `sender_id=eq.${userId}`,
        },
        (payload) => {
          // Avoid double-processing self-messages that match both sender and recipient filters
          // Note: For DELETE, we check payload.old since payload.new is empty
          if (payload.old?.sender_id === payload.old?.recipient_id) {
            return;
          }
          handleDelete(payload);
        }
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          logger.debug("Real-time: Connected to messages channel", { channelName });
          setIsConnected(true);
          setError(null);
        } else if (status === "CHANNEL_ERROR") {
          logger.warn("Real-time: Channel error for messages", { channelName });
          setIsConnected(false);
          setError(new Error("Failed to connect to real-time channel"));
        } else if (status === "CLOSED") {
          logger.debug("Real-time: Channel closed", { channelName });
          setIsConnected(false);
        }
      });

    channelRef.current = channel;

    // Cleanup: unsubscribe when component unmounts or userId changes
    return () => {
      if (channelRef.current) {
        logger.debug("Real-time: Unsubscribing from messages channel", { channelName });
        supabase.removeChannel(channelRef.current);
        channelRef.current = null;
        setIsConnected(false);
      }
    };
  }, [userId]); // Only re-subscribe when userId changes, not when callbacks change

  return {
    isConnected,
    error,
  };
}

export default useRealtimeMessages;
