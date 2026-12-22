"use client";
import { useAuth } from "@/app/hooks/useAuth";
import LoadingSpinner from "../Common/LoadingSpinner";
import AccessDenied from "./AccessDenied";

/**
 * AdminRoute - Protects routes that require admin privileges
 * Shows loading spinner while checking auth, AccessDenied for non-admins
 */
export default function AdminRoute({ children }) {
  const { user, isAdmin, loading } = useAuth();

  // Show loading while auth is being checked
  if (loading) {
    return <LoadingSpinner fullScreen message="Checking permissions..." />;
  }

  // Not logged in
  if (!user) {
    return <AccessDenied reason="login" />;
  }

  // Logged in but not admin
  if (!isAdmin) {
    return <AccessDenied reason="admin" />;
  }

  return <>{children}</>;
}
