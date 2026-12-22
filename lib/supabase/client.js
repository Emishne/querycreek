'use client';

import { createBrowserClient } from '@supabase/ssr';

let client = null;

export function createClient() {
  // Prevent running during SSR/build
  if (typeof window === 'undefined') return null;

  // Return existing client if already created
  if (client) return client;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // Return null if env vars are missing (e.g., during build)
  if (!url || !anon) {
    return null;
  }

  // Create and cache the client
  client = createBrowserClient(url, anon);
  return client;
}
