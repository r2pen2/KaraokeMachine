'use client';

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { ApiError, fetchMe } from '../lib/db/firestore';

/** The joed.dev signed-in user. Signing in happens before the app loads (joed.dev's sign-in, Traefik sso@file). */
export type AppUser = {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string | null;
};

type AuthContextValue = {
  user: AppUser | null;
  loading: boolean;
  /** Set when the app can't reach its data (e.g. the database isn't connected yet). */
  error: string | null;
  signOut: () => void;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const SIGN_OUT_URL = `https://auth.joed.dev/oauth2/sign_out?rd=${encodeURIComponent('https://access.joed.dev/')}`;

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchMe()
      .then((me) => setUser({ ...me, photoURL: null }))
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Could not load your account.'))
      .finally(() => setLoading(false));
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      error,
      signOut() {
        window.location.href = SIGN_OUT_URL;
      },
    }),
    [user, loading, error]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
