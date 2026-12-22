"use client";
import { useState, useEffect } from "react";
import { queryApi } from "@/lib/api/frontend";

import { useAuth } from "../hooks/useAuth";
import ProtectedRoute from "../components/Auth/ProtectedRoute";
import NavBar from "../components/Navigation/NavBar";
import Footer from "../components/Footer";
import StatsCard from "../components/Cards/StatsCard";
import QueryCard from "../components/Cards/QueryCard";
import { Container, Heading, Alert, AlertDescription, LoadingSpinner, EmptyState, toast } from "@/components/ui";
import logger from '@/lib/logger';

export default function MySharesPage() {
  return (
    <ProtectedRoute>
      <MySharesContent />
    </ProtectedRoute>
  );
}

function MySharesContent() {
  const { user, unreadCount } = useAuth();
  const [myShares, setMyShares] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (user) {
      fetchMyShares(user.id);
    }
  }, [user]);

  async function fetchMyShares(userId) {
    try {
      const { data } = await queryApi.list({
        userId,
        sortBy: 'created_at',
        sortOrder: 'desc',
        limit: 100
      });

      setMyShares(data || []);
    } catch (error) {
      logger.error("Error:", error);
      setError("Failed to load your shares");
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(queryId) {
    try {
      await queryApi.delete(queryId);
      setMyShares(prev => prev.filter(share => share.id !== queryId));
      toast.success("Share deleted successfully");
    } catch (error) {
      logger.error("Delete error:", error);
      toast.error("Failed to delete share");
      throw error;
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <NavBar user={user} unreadCount={unreadCount} />
        <LoadingSpinner fullScreen message="Loading your shares..." />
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
              My Shares
            </Heading>
            <p className="text-muted-foreground">
              All your shared query letters ({myShares.length} total)
            </p>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <StatsCard
              label="Total Shares"
              value={myShares.length}
            icon="📝"
            iconBgColor="bg-primary/10"
            iconColor="text-primary"
          />

          <StatsCard
            label="Full Requests"
            value={myShares.filter(share => share.response_type?.toLowerCase() === 'full request').length}
            icon="✅"
            iconBgColor="bg-green-100 dark:bg-green-900/20"
            iconColor="text-green-600 dark:text-green-400"
          />

          <StatsCard
            label="Partial Requests"
            value={myShares.filter(share => share.response_type?.toLowerCase() === 'partial request').length}
            icon="📄"
            iconBgColor="bg-blue-100 dark:bg-blue-900/20"
            iconColor="text-blue-600 dark:text-blue-400"
          />
        </div>

        {/* Error Message */}
        {error && (
          <Alert variant="destructive" className="mb-6">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Shares List */}
        {myShares.length === 0 ? (
          <EmptyState
            icon="📝"
            title="No shares yet"
            description="You haven't shared any query letters yet. Start sharing to track your progress!"
            actionLabel="Share Your First Query"
            actionHref="/submit"
          />
        ) : (
          <div className="space-y-4">
            {myShares.map((share) => (
              <QueryCard 
                key={share.id} 
                query={share}
                showDelete={true}
                onDelete={handleDelete}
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
