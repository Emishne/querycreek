"use client";
import { createContext, useState, useEffect, useCallback, useRef } from "react";
import { userApi, messageApi, authApi } from "@/lib/api/frontend";
import { createClient } from "@/lib/supabase/client";
import logger from "@/lib/logger";

// Polling interval for auth state fallback (in milliseconds)
// Reduced from 30s to 60s since real-time updates are now primary
const FALLBACK_POLLING_INTERVAL = 60000;


export const AuthContext = createContext({
  user: null,
  username: null,
  loading: true,
  unreadCount: 0,
  isAdmin: false,
  refreshUnreadCount: () => {},
  refreshAuth: () => {},
  logout: () => {}
});

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [username, setUsername] = useState(null);
  const [loading, setLoading] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isAdmin, setIsAdmin] = useState(false);
  
  // Refs to track current state values for use in intervals (avoids stale closures)
  const userRef = useRef(null);
  const usernameRef = useRef(null);
  
  // Keep refs in sync with state
  useEffect(() => {
    userRef.current = user;
  }, [user]);
  
  useEffect(() => {
    usernameRef.current = username;
  }, [username]);

  const fetchUsername = useCallback(async (userId) => {
    try {
      const profile = await userApi.getProfile();
      return profile?.username || null;
    } catch (error) {
      logger.error("Error fetching username:", error);
      return null;
    }
  }, []);

  const fetchUnreadCount = useCallback(async (userId) => {
    try {
      const messages = await messageApi.getInbox();
      const unread = messages.filter(m => m.recipient_id === userId && !m.is_read);
      return unread.length;
    } catch (error) {
      logger.error("Error fetching unread count:", error);
      return 0;
    }
  }, []);

  const refreshUnreadCount = useCallback(async () => {
    if (user) {
      const count = await fetchUnreadCount(user.id);
      setUnreadCount(count);
    }
  }, [user, fetchUnreadCount]);

  const refreshAuth = useCallback(async () => {
    try {
      setLoading(true);
      logger.debug("Refreshing auth state");
      
      const profile = await userApi.getProfile();
      
      if (profile?.id) {
        // User is authenticated - fetch unread count
        try {
          const messages = await messageApi.getInbox();
          const unread = messages.filter(m => m.recipient_id === profile.id && !m.is_read);
          const count = unread.length;
          
          // Update all state atomically
          setUser({ id: profile.id, email: profile.email });
          setUsername(profile.username);
          setIsAdmin(profile.is_admin === true);
          setUnreadCount(count);
        } catch (error) {
          logger.error("Error fetching unread count:", error);
          // Still set user even if unread count fails
          setUser({ id: profile.id, email: profile.email });
          setUsername(profile.username);
          setIsAdmin(profile.is_admin === true);
          setUnreadCount(0);
        }
      } else {
        // No profile means not authenticated
        setUser(null);
        setUsername(null);
        setIsAdmin(false);
        setUnreadCount(0);
      }
    } catch (error) {
      logger.error("Error refreshing auth:", error);
      // On error, clear auth state
      setUser(null);
      setUsername(null);
      setIsAdmin(false);
      setUnreadCount(0);
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      logger.debug("Logout initiated");
      
      if (typeof window !== 'undefined') {
        localStorage.clear();
        sessionStorage.clear();
      }
      
      await authApi.signOut();
      window.location.href = '/';
    } catch (error) {
      logger.error("Error logging out:", error);
      if (typeof window !== 'undefined') {
        localStorage.clear();
        sessionStorage.clear();
      }
      window.location.href = '/';
    }
  }, []);

  // Effect 1: Initial auth check - runs once on mount
  useEffect(() => {
    const initAuth = async () => {
      try {
        // First check if there's a local session before making API calls
        // This avoids unnecessary /me API calls for unauthenticated users
        const supabase = createClient();
        if (!supabase) {
          // Can't check session (e.g., during SSR), skip auth check
          setLoading(false);
          return;
        }
        
        const { data: { session } } = await supabase.auth.getSession();
        
        // If no local session exists, user is not authenticated - skip API call
        if (!session) {
          setUser(null);
          setUsername(null);
          setIsAdmin(false);
          setUnreadCount(0);
          setLoading(false);
          return;
        }
        
        // Session exists - now fetch the full profile via API
        const profile = await userApi.getProfile();
        
        if (profile?.id) {
          // User is authenticated
          setUser({ id: profile.id, email: profile.email });
          setUsername(profile.username);
          setIsAdmin(profile.is_admin === true);
          const count = await fetchUnreadCount(profile.id);
          setUnreadCount(count);
        } else {
          setUser(null);
          setUsername(null);
          setIsAdmin(false);
          setUnreadCount(0);
        }
      } catch (error) {
        // If profile fetch fails with 401, user is not authenticated
        if (error.status === 401) {
          setUser(null);
          setUsername(null);
          setIsAdmin(false);
          setUnreadCount(0);
        } else {
          logger.error("Auth check error:", error);
        }
      } finally {
        setLoading(false);
      }
    };

    initAuth();
  }, [fetchUnreadCount]);

  // Effect 2: Real-time subscription for unread count updates via WebSocket
  // Note: This subscription is specifically for the global unread badge count.
  // Page-level message updates are handled by useRealtimeMessages hook.
  useEffect(() => {
    // Only subscribe if user is logged in
    if (!user?.id) {
      return;
    }

    const supabase = createClient();
    
    // Don't subscribe if Supabase client isn't available (e.g., during SSR)
    if (!supabase) {
      logger.debug("Real-time: Supabase client not available for auth context");
      return;
    }

    const userId = user.id;
    const channelName = `auth-unread-count:${userId}`;
    
    // Debounce timer for batching rapid UPDATE/DELETE events
    let debounceTimer = null;
    const debouncedRefresh = () => {
      if (debounceTimer) {
        clearTimeout(debounceTimer);
      }
      debounceTimer = setTimeout(async () => {
        const count = await fetchUnreadCount(userId);
        setUnreadCount(count);
      }, 300); // 300ms debounce
    };
    
    // Subscribe to message changes for unread count tracking only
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
        () => {
          // New message received - increment unread count
          logger.debug("Real-time: New message received, updating unread count");
          setUnreadCount((prev) => prev + 1);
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
        () => {
          // Message updated (e.g., marked as read) - refresh count from server
          // Note: payload.old may not be available without REPLICA IDENTITY FULL
          logger.debug("Real-time: Message updated, refreshing unread count");
          debouncedRefresh();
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
        () => {
          // Message deleted - refresh count from server
          // Note: payload.old may not be available without REPLICA IDENTITY FULL
          logger.debug("Real-time: Message deleted, refreshing unread count");
          debouncedRefresh();
        }
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          logger.debug("Real-time: Connected to auth messages channel", { channelName });
        } else if (status === "CHANNEL_ERROR") {
          logger.warn("Real-time: Channel error for auth messages", { channelName });
        }
      });

    // Cleanup: unsubscribe when user changes or component unmounts
    return () => {
      if (debounceTimer) {
        clearTimeout(debounceTimer);
      }
      logger.debug("Real-time: Unsubscribing from auth messages channel", { channelName });
      supabase.removeChannel(channel);
    };
  }, [user?.id, fetchUnreadCount]); // Re-subscribe when user changes

  // Effect 3: Fallback polling for auth state changes (less frequent with real-time)
  // This is kept as a backup for when WebSocket connection fails
  // Only runs when user is authenticated to avoid unnecessary API calls
  useEffect(() => {
    // Don't poll if user is not authenticated
    if (!user?.id) {
      return;
    }
    
    // Poll for auth state changes at reduced frequency since we have real-time updates
    const interval = setInterval(async () => {
      try {
        const profile = await userApi.getProfile();
        if (profile?.id) {
          // Only update user state if values actually changed to avoid unnecessary re-renders
          const currentUser = userRef.current;
          if (!currentUser || currentUser.id !== profile.id || currentUser.email !== profile.email) {
            setUser({ id: profile.id, email: profile.email });
          }
          // Use ref to get current username value (avoids stale closure)
          if (profile.username !== usernameRef.current) {
            setUsername(profile.username);
          }
        }
      } catch (error) {
        // Use ref to get current user value (avoids stale closure)
        if (error.status === 401 && userRef.current) {
          // User was logged out
          setUser(null);
          setUsername(null);
          setUnreadCount(0);
        }
      }
    }, FALLBACK_POLLING_INTERVAL);

    return () => {
      clearInterval(interval);
    };
  }, [user?.id]); // Re-run when user changes - only poll when authenticated

  const value = {
    user,
    username,
    loading,
    unreadCount,
    isAdmin,
    refreshUnreadCount,
    refreshAuth,
    logout
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}
