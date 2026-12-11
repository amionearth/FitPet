import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

type AuthMode = 'loading' | 'welcome' | 'guest' | 'account';
type ActionResult = { ok: boolean; message?: string };
type AuthContextValue = {
  mode: AuthMode;
  session: Session | null;
  user: User | null;
  loading: boolean;
  configured: boolean;
  notice: string;
  chooseGuest: () => void;
  signUp: (input: { email: string; password: string; displayName: string }) => Promise<ActionResult>;
  signIn: (input: { email: string; password: string }) => Promise<ActionResult>;
  requestPasswordReset: (email: string) => Promise<ActionResult>;
  updatePassword: (password: string) => Promise<ActionResult>;
  signOut: () => Promise<ActionResult>;
  deleteAccount: () => Promise<ActionResult>;
};

const AuthContext = createContext<AuthContextValue | null>(null);
const MODE_KEY = 'fitpet:auth-mode';

function hasSavedGuestJourney() {
  try {
    const raw = localStorage.getItem('fitpet:v1') ?? localStorage.getItem('petfit:v1');
    return Boolean(raw && JSON.parse(raw)?.profile);
  } catch {
    return false;
  }
}

function initialMode(): AuthMode {
  return localStorage.getItem(MODE_KEY) === 'guest' || hasSavedGuestJourney() ? 'guest' : 'welcome';
}

function authErrorMessage(error: unknown) {
  const message = error instanceof Error ? error.message : '';
  if (/invalid login credentials/i.test(message)) return 'Email or password is incorrect.';
  if (/email not confirmed/i.test(message)) return 'Verify your email using the link we sent, then sign in.';
  if (/already registered|user already exists/i.test(message)) return 'An account already uses this email. Try signing in.';
  if (/rate limit|too many requests/i.test(message)) return 'Too many attempts. Wait a few minutes and try again.';
  if (/password should be at least/i.test(message)) return 'Use a password with at least 8 characters.';
  return message || 'We could not complete that request. Check your connection and try again.';
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [mode, setMode] = useState<AuthMode>('loading');
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!supabase) {
      if (localStorage.getItem(MODE_KEY) === 'account') setNotice('Cloud sign-in is unavailable. This device can continue in guest mode.');
      setMode(initialMode());
      setLoading(false);
      return;
    }
    let active = true;
    const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!active) return;
      setSession(nextSession);
      if (nextSession) {
        localStorage.setItem(MODE_KEY, 'account');
        setMode('account');
        if (event === 'SIGNED_IN') setNotice('');
      } else if (event === 'SIGNED_OUT' || event === 'TOKEN_REFRESHED') {
        setMode('guest');
        localStorage.setItem(MODE_KEY, 'guest');
      }
    });
    void supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      setSession(data.session);
      if (data.session) {
        localStorage.setItem(MODE_KEY, 'account');
        setMode('account');
      } else {
        if (error || localStorage.getItem(MODE_KEY) === 'account') setNotice('Your cloud session expired or could not be restored. Sign in again or continue as a guest.');
        setMode(initialMode());
      }
      setLoading(false);
    }).catch(() => {
      if (!active) return;
      setNotice('Your cloud session could not be restored. Sign in again or continue as a guest.');
      setMode(initialMode());
      setLoading(false);
    });
    return () => { active = false; listener.subscription.unsubscribe(); };
  }, []);

  const value = useMemo<AuthContextValue>(() => ({
    mode,
    session,
    user: session?.user ?? null,
    loading,
    configured: isSupabaseConfigured,
    notice,
    chooseGuest: () => {
      localStorage.setItem(MODE_KEY, 'guest');
      setNotice('');
      setMode('guest');
    },
    signUp: async ({ email, password, displayName }) => {
      if (!supabase) return { ok: false, message: 'Cloud accounts are not configured. Continue as a guest or set up Supabase first.' };
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { display_name: displayName }, emailRedirectTo: window.location.origin + '/auth/callback' },
      });
      if (error) return { ok: false, message: authErrorMessage(error) };
      if (!data.session) return { ok: true, message: 'Check your email to verify your account, then sign in.' };
      return { ok: true, message: 'Account created. Finish setting up your FitPet profile.' };
    },
    signIn: async ({ email, password }) => {
      if (!supabase) return { ok: false, message: 'Cloud accounts are not configured. Continue as a guest or set up Supabase first.' };
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      return error ? { ok: false, message: authErrorMessage(error) } : { ok: true };
    },
    requestPasswordReset: async (email) => {
      if (!supabase) return { ok: false, message: 'Cloud accounts are not configured. Continue as a guest or set up Supabase first.' };
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin + '/auth/reset' });
      return error ? { ok: false, message: authErrorMessage(error) } : { ok: true, message: 'If an account matches that email, a reset link is on its way.' };
    },
    updatePassword: async (password) => {
      if (!supabase) return { ok: false, message: 'Cloud accounts are not configured.' };
      const { error } = await supabase.auth.updateUser({ password });
      return error ? { ok: false, message: authErrorMessage(error) } : { ok: true, message: 'Password updated. You can return to FitPet.' };
    },
    signOut: async () => {
      if (!supabase) return { ok: false, message: 'Cloud accounts are not configured.' };
      const { error } = await supabase.auth.signOut();
      if (error) return { ok: false, message: authErrorMessage(error) };
      localStorage.setItem(MODE_KEY, 'guest');
      setSession(null);
      setMode('guest');
      return { ok: true, message: 'Signed out. Your local guest journey remains on this device.' };
    },
    deleteAccount: async () => {
      if (!supabase) return { ok: false, message: 'Cloud accounts are not configured.' };
      const { error } = await supabase.functions.invoke('delete-account', { method: 'POST' });
      if (error) return { ok: false, message: authErrorMessage(error) };
      await supabase.auth.signOut();
      localStorage.setItem(MODE_KEY, 'guest');
      setSession(null);
      setMode('guest');
      return { ok: true, message: 'Account deleted. Local data on this device was kept.' };
    },
  }), [mode, session, loading, notice]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider.');
  return value;
}
