import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase.ts';

interface AuthContextValue {
  user: User | null;
  authLoading: boolean;
  watchlistSymbols: Set<string>;
  watchlistLoading: boolean;
  authModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  getToken: () => Promise<string | null>;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  toggleWatchlist: (symbol: string) => Promise<void>;
  refreshWatchlist: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [watchlistSymbols, setWatchlistSymbols] = useState<Set<string>>(new Set());
  const [watchlistLoading, setWatchlistLoading] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const getToken = useCallback(async () => {
    if (!auth.currentUser) return null;
    return auth.currentUser.getIdToken();
  }, []);

  const refreshWatchlist = useCallback(async () => {
    if (!auth.currentUser) {
      setWatchlistSymbols(new Set());
      return;
    }
    setWatchlistLoading(true);
    try {
      const token = await auth.currentUser.getIdToken();
      const resp = await fetch('/api/watchlist', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (resp.ok) {
        const data = (await resp.json()) as { items?: Array<{ symbol: string }> };
        setWatchlistSymbols(new Set((data.items ?? []).map((i) => i.symbol)));
      }
    } catch (err) {
      console.error('Failed to refresh watchlist:', err);
    } finally {
      setWatchlistLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthLoading(false);
      if (firebaseUser) {
        setAuthModalOpen(false);
        void refreshWatchlist();
      } else {
        setWatchlistSymbols(new Set());
      }
    });
    return () => unsub();
  }, [refreshWatchlist]);

  const signInWithGoogle = async () => {
    await signInWithPopup(auth, googleAuthProvider);
  };

  const signInWithEmail = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email, password);
  };

  const signUpWithEmail = async (email: string, password: string) => {
    await createUserWithEmailAndPassword(auth, email, password);
  };

  const signOut = async () => {
    await firebaseSignOut(auth);
    setWatchlistSymbols(new Set());
  };

  const toggleWatchlist = async (symbol: string) => {
    if (!auth.currentUser) {
      setAuthModalOpen(true);
      return;
    }

    const token = await auth.currentUser.getIdToken();
    const upper = symbol.toUpperCase();
    const isSaved = watchlistSymbols.has(upper);

    // Optimistic update
    setWatchlistSymbols((prev) => {
      const next = new Set(prev);
      if (isSaved) next.delete(upper);
      else next.add(upper);
      return next;
    });

    try {
      const resp = await fetch(isSaved ? `/api/watchlist/${encodeURIComponent(upper)}` : '/api/watchlist', {
        method: isSaved ? 'DELETE' : 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          ...(isSaved ? {} : { 'Content-Type': 'application/json' }),
        },
        body: isSaved ? undefined : JSON.stringify({ symbol: upper }),
      });

      if (!resp.ok) {
        throw new Error('Watchlist update failed');
      }
    } catch {
      // Revert on failure
      setWatchlistSymbols((prev) => {
        const next = new Set(prev);
        if (isSaved) next.add(upper);
        else next.delete(upper);
        return next;
      });
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authLoading,
        watchlistSymbols,
        watchlistLoading,
        authModalOpen,
        openAuthModal: () => setAuthModalOpen(true),
        closeAuthModal: () => setAuthModalOpen(false),
        getToken,
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        signOut,
        toggleWatchlist,
        refreshWatchlist,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
