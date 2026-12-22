"use client";
import { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";

import { useAuth } from "../hooks/useAuth";
import NavBar from "../components/Navigation/NavBar";
import Footer from "../components/Footer";
import StatsCard from "../components/Cards/StatsCard";
import EmptyState from "../components/Lists/EmptyState";
import AgentCard from "../components/Cards/AgentCard";
import ProtectedRoute from "../components/Auth/ProtectedRoute";
import { Button, Card, CardContent, CardHeader, Badge, Avatar, AvatarFallback, Container, LoadingSpinner } from "@/components/ui";
import logger from '@/lib/logger';
import { 
  fetchWatchlistData, 
  fetchFollowedAgentsCount, 
  fetchMyShares, 
  fetchRecentQueries,
  getTimeAgo
} from '@/lib/utils';
import { 
  DASHBOARD_WATCHLIST_LIMIT, 
  DASHBOARD_RECENT_QUERIES_LIMIT 
} from '@/lib/constants';

function DashboardContent() {
  const { user, username, unreadCount, loading: authLoading } = useAuth();
  const [myShares, setMyShares] = useState([]);
  const [recentQueries, setRecentQueries] = useState([]);
  const [watchlistData, setWatchlistData] = useState([]);
  const [followedAgentsCount, setFollowedAgentsCount] = useState(0);
  const [dataLoading, setDataLoading] = useState(true);

  // Define wrapper functions for data fetching
  const loadWatchlistData = useCallback(async () => {
    const data = await fetchWatchlistData(DASHBOARD_WATCHLIST_LIMIT);
    setWatchlistData(data);
  }, []);

  const loadFollowedAgentsCount = useCallback(async (userId) => {
    const count = await fetchFollowedAgentsCount(userId);
    setFollowedAgentsCount(count);
  }, []);

  const loadMyShares = useCallback(async (userId) => {
    const shares = await fetchMyShares(userId);
    setMyShares(shares);
  }, []);

  const loadRecentQueries = useCallback(async () => {
    const queries = await fetchRecentQueries(DASHBOARD_RECENT_QUERIES_LIMIT);
    setRecentQueries(queries);
  }, []);

  // Fetch data when user is available
  useEffect(() => {
    if (user) {
      Promise.all([
        loadMyShares(user.id),
        loadRecentQueries(),
        loadWatchlistData(),
        loadFollowedAgentsCount(user.id)
      ]).finally(() => setDataLoading(false));
    } else {
      setDataLoading(false);
    }
  }, [user, loadMyShares, loadRecentQueries, loadWatchlistData, loadFollowedAgentsCount]);

  // Refresh watchlist when page becomes visible
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden && user) {
        loadWatchlistData();
        loadFollowedAgentsCount(user.id);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [user, loadWatchlistData, loadFollowedAgentsCount]);

  // Refresh on focus
  useEffect(() => {
    const handleFocus = () => {
      if (user) {
        loadWatchlistData();
        loadFollowedAgentsCount(user.id);
      }
    };

    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [user, loadWatchlistData, loadFollowedAgentsCount]);

  // Periodic refresh every 30 seconds
  useEffect(() => {
    if (!user) return;
    
    const interval = setInterval(() => {
      loadWatchlistData();
      loadFollowedAgentsCount(user.id);
    }, 30000);

    return () => clearInterval(interval);
  }, [user, loadWatchlistData, loadFollowedAgentsCount]);

  // Computed stats (must be before any conditional returns)
  const pendingCount = useMemo(() => {
    return myShares.filter(share => 
      !share.response_type || 
      share.response_type.toLowerCase() === 'no response' ||
      share.response_type.toLowerCase() === 'pending'
    ).length;
  }, [myShares]);

  const successRate = useMemo(() => {
    if (myShares.length === 0) return 0;
    const successfulShares = myShares.filter(share => {
      const type = share.response_type?.toLowerCase();
      return type === 'full request' || type === 'partial request' || type === 'signed';
    }).length;
    return Math.round((successfulShares / myShares.length) * 100);
  }, [myShares]);

  const recentMyShares = useMemo(() => {
    return myShares.slice(0, 3);
  }, [myShares]);

  // Get username for personalized greeting
  const displayName = username || 'Writer';

  // Show loading spinner while checking auth or loading data
  if (authLoading || (user && dataLoading)) {
    return (
      <div className="min-h-screen bg-background">
        <NavBar user={user} unreadCount={unreadCount} />
        <LoadingSpinner fullScreen message="Loading your dashboard..." />
      </div>
    );
  }

  const getResponseTypeBadgeVariant = (responseType) => {
    const type = responseType?.toLowerCase();
    if (type === 'full request') return 'default';
    if (type === 'partial request') return 'secondary';
    if (type === 'signed') return 'default';
    return 'outline';
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <NavBar user={user} unreadCount={unreadCount} />

      <main className="flex-1">
        <Container className="py-8">
        {/* Welcome Section */}
        <Card className="mb-8">
          <CardContent className="p-6">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div>
                <h1 className="text-2xl font-bold mb-2">
                  Welcome back, {displayName}! 👋
                </h1>
                <p className="text-muted-foreground">
                  {pendingCount > 0 
                    ? `You have ${pendingCount} ${pendingCount === 1 ? 'query' : 'queries'} awaiting response.`
                    : 'Track your query letter progress and discover what works for other writers.'}
                </p>
              </div>
              <div className="flex gap-3">
                <Button asChild>
                  <Link href="/submit">Share Query</Link>
                </Button>
                <Button asChild variant="outline">
                  <Link href="/search">Browse All</Link>
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Metrics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatsCard
            label="Your Shares"
            value={myShares.length}
            icon="✅"
            iconBgColor="bg-green-100"
            iconColor="text-green-600"
            subtitle={`${myShares.filter(share => share.response_type?.toLowerCase() === 'partial request').length} partial, ${myShares.filter(share => share.response_type?.toLowerCase() === 'full request').length} full`}
          />
          
          <StatsCard
            label="Agents Tracking"
            value={followedAgentsCount}
            icon="👀"
            iconBgColor="bg-primary/10"
            iconColor="text-primary"
            subtitle="On your watchlist"
          />

          <StatsCard
            label="Pending Responses"
            value={pendingCount}
            icon="⏳"
            iconBgColor="bg-yellow-100"
            iconColor="text-yellow-600"
            subtitle={pendingCount > 0 ? "Awaiting agent response" : "All caught up!"}
          />

          <StatsCard
            label="Success Rate"
            value={`${successRate}%`}
            icon="📈"
            iconBgColor="bg-blue-100"
            iconColor="text-blue-600"
            subtitle="Partial + Full requests"
          />
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column */}
          <div className="lg:col-span-2 space-y-8">
            {/* New Queries */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-4">
                <h2 className="text-lg font-semibold">🆕 Recent Community Queries</h2>
                <Button asChild variant="link" size="sm">
                  <Link href="/search">View all</Link>
                </Button>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {recentQueries.length === 0 ? (
                    <div className="text-center py-8">
                      <p className="text-muted-foreground text-sm">No queries shared recently</p>
                    </div>
                  ) : (
                    recentQueries.map((query) => (
                      <Link 
                        key={query.id} 
                        href={`/query/${query.id}`}
                        className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg hover:bg-muted transition-colors"
                      >
                        <Avatar className="h-8 w-8">
                          <AvatarFallback className="bg-primary/10 text-primary text-xs">
                            {query.response_type?.toLowerCase() === 'full request' ? 'FR' : 
                             query.response_type?.toLowerCase() === 'partial request' ? 'PR' : 'QR'}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-medium text-sm truncate">
                            {query.genre} • {query.agent_name}
                          </h3>
                          <p className="text-xs text-muted-foreground mt-1">
                            {query.username === 'Anonymous User' ? 'Anonymous' : query.username}
                            {' '}• {getTimeAgo(query.created_at)}
                          </p>
                        </div>
                        <Badge variant={getResponseTypeBadgeVariant(query.response_type)}>
                          {query.response_type?.toUpperCase() || 'NO RESPONSE'}
                        </Badge>
                      </Link>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>

            {/* My Recent Shares */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-4">
                <h2 className="text-lg font-semibold">📝 My Recent Shares</h2>
                <Button asChild variant="link" size="sm">
                  <Link href="/myshares">View all</Link>
                </Button>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {recentMyShares.length === 0 ? (
                    <div className="text-center py-8">
                      <p className="text-muted-foreground text-sm">You haven&apos;t shared any queries yet</p>
                      <Button asChild className="mt-4">
                        <Link href="/submit">Share Your First Query</Link>
                      </Button>
                    </div>
                  ) : (
                    recentMyShares.map((share) => (
                      <Link 
                        key={share.id} 
                        href={`/query/${share.id}`}
                        className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg hover:bg-muted transition-colors"
                      >
                        <Avatar className="h-8 w-8">
                          <AvatarFallback className="bg-primary/10 text-primary text-xs">
                            {share.agent_name?.charAt(0).toUpperCase() || 'Q'}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-medium text-sm truncate">
                            {share.agent_name}
                          </h3>
                          <p className="text-xs text-muted-foreground mt-1">
                            {share.genre} • {getTimeAgo(share.created_at)}
                          </p>
                        </div>
                        <Badge variant={getResponseTypeBadgeVariant(share.response_type)}>
                          {share.response_type?.toUpperCase() || 'PENDING'}
                        </Badge>
                      </Link>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Column */}
          <div className="space-y-8">
            {/* Your Watchlist */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-4">
                <h2 className="text-lg font-semibold">🚀 Your Watchlist</h2>
                {followedAgentsCount > DASHBOARD_WATCHLIST_LIMIT && (
                  <Button asChild variant="link" size="sm">
                    <Link href="/watchlist">Show more</Link>
                  </Button>
                )}
              </CardHeader>
              <CardContent>
                <div className="space-y-1">
                  {watchlistData.length > 0 ? (
                    watchlistData.map((item) => (
                      <AgentCard
                        key={item.id}
                        agentName={item.agentName}
                        hasUnread={item.hasUnread}
                        compact
                      />
                    ))
                  ) : (
                    <EmptyState
                      icon="👀"
                      title="No agents in your watchlist yet"
                      description="Follow agents to see their latest queries here"
                      showAction={false}
                    />
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
        </Container>
      </main>
    
      <Footer />
    </div>
  );
}

export default function DashboardPage() {
  return (
    <ProtectedRoute>
      <DashboardContent />
    </ProtectedRoute>
  );
}
