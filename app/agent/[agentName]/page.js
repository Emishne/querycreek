"use client";
import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Calendar, Clock, ArrowRight, ArrowLeft } from "lucide-react";
import { agentApi, queryApi } from "@/lib/api/frontend";
import { toast } from "sonner";

import { useAuth } from "../../hooks/useAuth";
import ProtectedRoute from "../../components/Auth/ProtectedRoute";
import NavBar from "../../components/Navigation/NavBar";
import Footer from "../../components/Footer";
import StatsCard from "../../components/Cards/StatsCard";
import { Container, Card, CardContent, Heading, Button, Badge, Avatar, AvatarFallback, LoadingSpinner, EmptyState } from "@/components/ui";
import logger from '@/lib/logger';
import { formatDate, calculateDaysBetween } from '@/lib/utils';

export default function AgentDetailPage() {
  return (
    <ProtectedRoute>
      <AgentDetailContent />
    </ProtectedRoute>
  );
}

function AgentDetailContent() {
  const { user, unreadCount } = useAuth();
  const params = useParams();
  const agentName = decodeURIComponent(params.agentName);
  
  const [loading, setLoading] = useState(true);
  const [queries, setQueries] = useState([]);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followLoading, setFollowLoading] = useState(false);

  // Calculate stats
  const stats = useMemo(() => {
    if (!queries.length) return { total: 0, fullRequests: 0, avgResponseDays: null };
    
    const fullRequests = queries.filter(q => 
      q.response_type?.toLowerCase().includes('full')
    ).length;
    
    const responseTimes = queries
      .filter(q => q.date_queried && q.date_responded)
      .map(q => calculateDaysBetween(q.date_queried, q.date_responded));
    
    const avgResponseDays = responseTimes.length > 0
      ? Math.round(responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length)
      : null;
    
    return { total: queries.length, fullRequests, avgResponseDays };
  }, [queries]);

  // Get agency from first query
  const agency = queries[0]?.agency || null;

  useEffect(() => {
    if (user && agentName) {
      fetchAgentQueries();
      checkFollowStatus();
    }
  }, [user, agentName]);

  async function fetchAgentQueries() {
    try {
      const { data: allQueries } = await queryApi.list({
        agentName: agentName,
        sortBy: 'created_at',
        sortOrder: 'desc',
        limit: 100
      });

      if (!allQueries || allQueries.length === 0) {
        setQueries([]);
        setLoading(false);
        return;
      }

      const queryList = allQueries.map(query => ({
        id: query.id,
        genre: query.genre,
        response_type: query.response_type,
        date_queried: query.date_queried,
        date_responded: query.date_responded,
        username: query.username || 'Anonymous',
        agent_name: query.agent_name || agentName,
        agency: query.agency,
        created_at: query.created_at,
        agent_feedback: query.agent_feedback,
        submit_anonymously: query.submit_anonymously ?? false
      }));

      setQueries(queryList);
    } catch (error) {
      logger.error("Error fetching agent queries:", error);
      setQueries([]);
    } finally {
      setLoading(false);
    }
  }

  async function checkFollowStatus() {
    try {
      const response = await agentApi.getProfile(agentName);
      setIsFollowing(response?.isFollowing ?? false);
    } catch (error) {
      logger.error("Error checking follow status:", error);
    }
  }

  async function handleFollowToggle() {
    if (!user || !agentName) return;
    
    setFollowLoading(true);
    try {
      const response = await agentApi.toggleFollow(agentName);
      const following = response?.following ?? false;
      setIsFollowing(following);
      await checkFollowStatus();
    } catch (error) {
      logger.error("Error handling follow toggle:", error);
      toast.error("Failed to update follow status", {
        description: error.message || "Please try again."
      });
    } finally {
      setFollowLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <NavBar user={user} unreadCount={unreadCount} />
        <LoadingSpinner fullScreen message="Loading agent queries..." />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <NavBar user={user} unreadCount={unreadCount} />

      <main className="flex-1">
        <Container className="py-8">
          {/* Back Link */}
        <Button
          variant="ghost"
          size="sm"
          className="mb-6"
          asChild
        >
          <Link href="/search">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Search
          </Link>
        </Button>

        {/* Agent Header */}
        <div className="flex items-start justify-between gap-4 mb-6 flex-wrap">
          <div className="flex items-center gap-4">
            <Avatar className="h-14 w-14">
              <AvatarFallback className="bg-primary/10 text-primary text-xl">
                {agentName.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div>
              <Heading level={1} className="mb-0">
                {agentName}
              </Heading>
              {agency && (
                <p className="text-muted-foreground">{agency}</p>
              )}
            </div>
          </div>
          <Button
            onClick={handleFollowToggle}
            disabled={followLoading}
            variant={isFollowing ? 'outline' : 'default'}
          >
            {followLoading ? '...' : (isFollowing ? 'Following' : 'Follow')}
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <StatsCard
            label="Total Queries"
            value={stats.total}
            icon="📝"
          />
          <StatsCard
            label="Full Requests"
            value={stats.fullRequests}
            icon="✅"
          />
          <StatsCard
            label="Avg Response"
            value={stats.avgResponseDays !== null ? `${stats.avgResponseDays} days` : 'N/A'}
            icon="⏱️"
          />
        </div>

        {/* Query List */}
        {queries.length > 0 ? (
          <div className="space-y-3">
            {queries.map((query) => (
              <AgentQueryCard key={query.id} query={query} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon="📝"
            title="No queries found"
            description={`No queries from ${agentName} yet`}
            actionLabel="Browse All Queries"
            actionHref="/search"
          />
        )}
        </Container>
      </main>
      
      <Footer />
    </div>
  );
}

/**
 * Simplified query card for agent page (no agent name shown)
 */
function AgentQueryCard({ query }) {
  const responseTypeVariant = getResponseTypeVariant(query.response_type);
  const responseDays = query.date_queried && query.date_responded
    ? calculateDaysBetween(query.date_queried, query.date_responded)
    : null;

  return (
    <Card className="py-0">
      <CardContent className="p-4">
        <div className="flex items-center justify-between gap-4">
          {/* Left: Badge + Genre + Submitter */}
          <div className="flex items-center gap-3 flex-wrap flex-1 min-w-0">
            <Badge variant={responseTypeVariant} className="text-xs flex-shrink-0">
              {query.response_type || 'Unknown'}
            </Badge>
            {query.submit_anonymously && (
              <Badge variant="outline" className="text-xs flex-shrink-0">Anonymous</Badge>
            )}
            <span className="text-sm text-muted-foreground">
              {query.genre}
            </span>
            {!query.submit_anonymously && query.username && (
              <Link 
                href={`/messages/compose?to=${query.username}`}
                className="text-sm text-primary hover:underline"
              >
                @{query.username}
              </Link>
            )}
          </div>

          {/* Right: Date info + View link */}
          <div className="flex items-center gap-4 text-sm text-muted-foreground flex-shrink-0">
            <span className="flex items-center gap-1.5">
              <Calendar className="h-4 w-4" />
              {formatDate(query.date_queried)}
            </span>
            {responseDays !== null && (
              <span className="flex items-center gap-1.5">
                <Clock className="h-4 w-4" />
                {responseDays}d
              </span>
            )}
            <Link 
              href={`/query/${query.id}`}
              className="flex items-center gap-1 text-muted-foreground hover:text-primary transition-colors"
            >
              View
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function getResponseTypeVariant(responseType) {
  const type = responseType?.toLowerCase();
  if (type?.includes('full')) return 'default';
  if (type?.includes('partial')) return 'secondary';
  if (type?.includes('rejection')) return 'destructive';
  if (type?.includes('offer') || type?.includes('signed')) return 'default';
  return 'outline';
}
