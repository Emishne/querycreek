"use client";
import { useAuth } from "@/app/hooks/useAuth";
import LoginRequired from "./LoginRequired";
import LoadingSpinner from "../Common/LoadingSpinner";

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();

  // Show loading while auth is being checked
  if (loading) {
    return <LoadingSpinner fullScreen message="Authenticating..." />;
  }

  // Auth completed: show login if no user, otherwise show content
  if (!user) {
    return <LoginRequired />;
  }

  return <>{children}</>;
}
