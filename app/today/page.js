"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { queryApi } from "@/lib/api/frontend";

import { useAuth } from "../hooks/useAuth";
import NavBar from "../components/Navigation/NavBar";
import Footer from "../components/Footer";
import QueryCard from "../components/Cards/QueryCard";
import { Container, Heading, Alert, AlertDescription, LoadingSpinner, EmptyState } from "@/components/ui";
import logger from '@/lib/logger';

export default function TodayQueriesPage() {
  const { user, unreadCount } = useAuth();
  const [todayQueries, setTodayQueries] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTodayQueries();
  }, []);

  async function fetchTodayQueries() {
    try {
      logger.info("Fetching today's queries...");
      
      const { data } = await queryApi.list({
        sortBy: 'created_at',
        sortOrder: 'desc',
        limit: 20
      });

      logger.debug("Query completed", { count: data?.length || 0 });
      
      // Data already includes usernames from API
      const queriesWithUsernames = (data || []).map(query => ({
        ...query,
        username: query.submit_anonymously ? 'Anonymous User' : (query.username || 'Unknown User')
      }));
      
      logger.debug("Queries loaded", { count: queriesWithUsernames.length });
      setTodayQueries(queriesWithUsernames);
    } catch (error) {
      logger.error("Error:", error);
      setError("Failed to load today's queries");
      setTodayQueries([]);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <NavBar user={user} unreadCount={unreadCount} />
        <LoadingSpinner fullScreen message="Loading recent queries..." />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <NavBar user={user} unreadCount={unreadCount} />

      <main className="flex-1">
        <Container className="py-8">
        {/* Header */}
        <div className="mb-8">
          <Heading level={1} className="mb-2">
            Recent Queries
          </Heading>
          <p className="text-muted-foreground">
            {todayQueries.length} query{todayQueries.length !== 1 ? 'ies' : 'y'} shared recently
          </p>
        </div>

        {error && (
          <Alert variant="destructive" className="mb-6">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Queries List */}
        {todayQueries.length === 0 ? (
          <EmptyState
            icon="📝"
            title="No queries shared yet"
            description="Be the first to share a query letter!"
            actionLabel={user ? "Share Your Query" : undefined}
            actionHref={user ? "/submit" : undefined}
            showAction={!!user}
          />
        ) : (
          <div className="space-y-4">
            {todayQueries.map((query) => (
              <QueryCard
                key={query.id}
                query={query}
                source="today"
              />
            ))}
          </div>
        )}
        </Container>
      </main>
      
      <Footer />
    </div>
  );
}
