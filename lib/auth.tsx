import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from './supabase';
import { Profile } from './types';

interface AuthState {
  loading: boolean;
  userId: string | null;
  profile: Profile | null;
  refreshProfile: () => Promise<void>;
  signInWithUsername: (username: string) => Promise<string | null>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState>({
  loading: true,
  userId: null,
  profile: null,
  refreshProfile: async () => {},
  signInWithUsername: async () => null,
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);

  async function loadProfile(uid: string) {
    const { data } = await supabase.from('profiles').select('*').eq('id', uid).single();
    setProfile((data as Profile) ?? null);
  }

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (session?.user) {
        setUserId(session.user.id);
        await loadProfile(session.user.id);
      }
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setUserId(session?.user?.id ?? null);
      if (!session?.user) setProfile(null);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  /** Anonymous sign-in + claim a username. Returns error message or null. */
  async function signInWithUsername(username: string): Promise<string | null> {
    const name = username.trim();
    if (name.length < 3 || name.length > 20) return 'Username must be 3-20 characters.';
    const { data, error } = await supabase.auth.signInAnonymously();
    if (error || !data.user) return error?.message ?? 'Sign-in failed. Is anonymous auth enabled in Supabase?';
    const { error: pErr } = await supabase.from('profiles').insert({ id: data.user.id, username: name });
    if (pErr) {
      await supabase.auth.signOut();
      return pErr.code === '23505' ? 'Username taken. Try another.' : pErr.message;
    }
    setUserId(data.user.id);
    await loadProfile(data.user.id);
    return null;
  }

  async function signOut() {
    await supabase.auth.signOut();
    setUserId(null);
    setProfile(null);
  }

  return (
    <AuthContext.Provider
      value={{
        loading,
        userId,
        profile,
        refreshProfile: async () => {
          if (userId) await loadProfile(userId);
        },
        signInWithUsername,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
