"use client";
import { useState, useEffect, useMemo } from "react";
import { notificationApi } from "@/lib/api/frontend";

import { useAuth } from "../hooks/useAuth";
import ProtectedRoute from "../components/Auth/ProtectedRoute";
import NavBar from "../components/Navigation/NavBar";
import Footer from "../components/Footer";
import AgentCard from "../components/Cards/AgentCard";
import {Container, Heading, LoadingSpinner, EmptyState } from "@/components/ui";
import logger from '@/lib/logger';
import { fetchWatchlistData } from '@/lib/utils';

export default function WatchlistPage() {
  return (
    <ProtectedRoute>
      <WatchlistContent />
    </ProtectedRoute>
  );
}

function WatchlistContent() {
  const { user, unreadCount } = useAuth();
  const [watchlistData, setWatchlistData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      loadWatchlistData();
    }
  }, [user]);

  // Sort watchlist: unread first, then by last activity
  const sortedWatchlist = useMemo(() => {
    return [...watchlistData].sort((a, b) => {
      // Unread items first
      if (a.hasUnread && !b.hasUnread) return -1;
      if (!a.hasUnread && b.hasUnread) return 1;
      
      // Then by last activity (most recent first)
      if (a.lastActivity && b.lastActivity) {
        return new Date(b.lastActivity) - new Date(a.lastActivity);
      }
      if (a.lastActivity) return -1;
      if (b.lastActivity) return 1;
      
      // Finally alphabetically
      return a.agentName.localeCompare(b.agentName);
    });
  }, [watchlistData]);

  const unreadAgentCount = useMemo(() => {
    return watchlistData.filter(item => item.hasUnread).length;
  }, [watchlistData]);

  async function markNotificationAsRead(notificationId) {
    try {
      await notificationApi.markAsRead(notificationId);
      
      // Update local state optimistically
      setWatchlistData(prev => 
        prev.map(item => 
          item.notificationId === notificationId 
            ? { ...item, isRead: true }
            : item
        )
      );
    } catch (error) {
      logger.error("Error marking notification as read:", error);
    }
  }

  async function loadWatchlistData() {
    try {
      const data = await fetchWatchlistData();
      setWatchlistData(data);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <NavBar user={user} unreadCount={unreadCount} />
        <LoadingSpinner fullScreen message="Loading your watchlist..." />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <NavBar user={user} unreadCount={unreadCount} />

      <main className="flex-1">
        <Container className="py-8">
          <div className="mb-6">
            <Heading level={1} className="mb-2">
              🚀 Your Watchlist
            </Heading>
            <p className="text-muted-foreground">
              {watchlistData.length > 0 
                ? `Following ${watchlistData.length} ${watchlistData.length === 1 ? 'agent' : 'agents'}${unreadAgentCount > 0 ? ` • ${unreadAgentCount} with new activity` : ''}`
                : 'Track queries from agents you follow'}
            </p>
          </div>

          {sortedWatchlist.length > 0 ? (
            <div className="space-y-3 gap-4 flex flex-col">
              {sortedWatchlist.map((item) => (
                <AgentCard
                  key={item.id}
                  agentName={item.agentName}
                  agency={item.agency}
                  hasUnread={item.hasUnread}
                  queryCount={item.queryCount}
                  myQueryCount={item.myQueryCount}
                  lastActivity={item.lastActivity}
                />
              ))}
            </div>
          ) : (
            <EmptyState
              icon="👀"
              title="No agents in your watchlist"
              description="Follow agents to see their latest queries here"
              actionLabel="Browse Agents"
              actionHref="/search"
            />
          )}
        </Container>
      </main>
      
      <Footer />
    </div>
  );
}
