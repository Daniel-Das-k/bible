import type { Session } from '@supabase/supabase-js';
import * as AppleAuthentication from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

import { startSyncLifecycle, useApp } from '@/lib/store';
import { supabase } from '@/lib/supabase';

type AuthContextValue = {
  session: Session | null;
  loading: boolean;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (email: string, password: string) => Promise<{ needsConfirmation: boolean }>;
  signInWithApple: () => Promise<void>;
  /** Returns false if the person closed the Google window. */
  signInWithGoogle: () => Promise<boolean>;
  sendPasswordReset: (email: string) => Promise<void>;
  setNewPassword: (password: string) => Promise<void>;
  exchangeCode: (code: string) => Promise<void>;
  setDisplayName: (name: string) => Promise<void>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

/** Turns Supabase's error messages into something a person can act on. */
export function friendlyError(e: unknown): string {
  const msg = (e as Error)?.message ?? String(e);
  if (/invalid login credentials/i.test(msg)) return 'That email and password don’t match. Check them or reset your password.';
  if (/email not confirmed/i.test(msg)) return 'Please confirm your email first. Check your inbox for the link we sent.';
  if (/already registered|already been registered/i.test(msg)) return 'There’s already an account with this email. Sign in instead.';
  if (/password should be at least/i.test(msg)) return 'Use a password of at least 6 characters.';
  if (/rate limit|too many/i.test(msg)) return 'Too many tries. Please wait a minute and try again.';
  if (/unable to validate email|invalid email/i.test(msg)) return 'That doesn’t look like an email address.';
  if (/network|fetch/i.test(msg)) return 'You seem to be offline. Check your connection and try again.';
  return msg;
}

function requireClient() {
  if (!supabase) throw new Error('Accounts are not set up yet. Add your Supabase keys to .env.');
  return supabase;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(Boolean(supabase));

  useEffect(() => {
    if (!supabase) return;
    startSyncLifecycle();
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      if (s?.user && (event === 'SIGNED_IN' || event === 'INITIAL_SESSION')) {
        useApp.getState().syncFromRemote(s.user.id);
      }
      if (event === 'SIGNED_OUT') useApp.getState().clearUser();
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const value: AuthContextValue = { session, loading, ...actions };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/** None of these depend on React state, so they're defined once and stay stable (safe in effect deps). */
const actions: Omit<AuthContextValue, 'session' | 'loading'> = {
  async signInWithGoogle() {
    const client = requireClient();
    const redirectTo = Linking.createURL('auth-callback');
    // Supabase builds the Google page; we open it in a secure in-app browser sheet.
    const { data, error } = await client.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo, skipBrowserRedirect: true, queryParams: { prompt: 'select_account' } },
    });
    if (error) throw error;
    const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
    if (result.type !== 'success') return false;
    const url = new URL(result.url);
    const failure = url.searchParams.get('error_description');
    if (failure) throw new Error(failure);
    const code = url.searchParams.get('code');
    if (!code) throw new Error('Google sign-in did not finish. Please try again.');
    const { error: exchangeError } = await client.auth.exchangeCodeForSession(code);
    if (exchangeError) throw exchangeError;
    return true;
  },
  async signInWithEmail(email, password) {
    const { error } = await requireClient().auth.signInWithPassword({
      email,
      password,
    });
    if (error) throw error;
  },
  async signUpWithEmail(email, password) {
    const { data, error } = await requireClient().auth.signUp({
      email,
      password,
      options: { emailRedirectTo: Linking.createURL('auth-callback') },
    });
    if (error) throw error;
    return { needsConfirmation: !data.session };
  },
  async signInWithApple() {
    const client = requireClient();
    // Apple gets the SHA-256 of the nonce; Supabase verifies against the raw one.
    const rawNonce = Crypto.randomUUID();
    const hashedNonce = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, rawNonce);
    const credential = await AppleAuthentication.signInAsync({
      requestedScopes: [AppleAuthentication.AppleAuthenticationScope.FULL_NAME, AppleAuthentication.AppleAuthenticationScope.EMAIL],
      nonce: hashedNonce,
    });
    if (!credential.identityToken) throw new Error('Apple did not return an identity token.');
    const { error } = await client.auth.signInWithIdToken({
      provider: 'apple',
      token: credential.identityToken,
      nonce: rawNonce,
    });
    if (error) throw error;
    // Apple only shares the name on the very first sign-in, so save it now.
    const name = [credential.fullName?.givenName, credential.fullName?.familyName].filter(Boolean).join(' ');
    if (name) await client.auth.updateUser({ data: { full_name: name } });
  },
  async sendPasswordReset(email) {
    const { error } = await requireClient().auth.resetPasswordForEmail(email, {
      redirectTo: Linking.createURL('reset-password'),
    });
    if (error) throw error;
  },
  async setNewPassword(password) {
    const { error } = await requireClient().auth.updateUser({ password });
    if (error) throw error;
  },
  async exchangeCode(code) {
    const { error } = await requireClient().auth.exchangeCodeForSession(code);
    if (error) throw error;
  },
  async setDisplayName(name) {
    const client = requireClient();
    const { data, error } = await client.auth.updateUser({
      data: { full_name: name.trim() },
    });
    if (error) throw error;
    if (data.user) await client.from('profiles').upsert({ id: data.user.id, display_name: name.trim() });
  },
  async signOut() {
    // Send anything still waiting before the account's data is cleared from this device.
    await Promise.race([useApp.getState().flush(), new Promise((r) => setTimeout(r, 4000))]);
    await requireClient().auth.signOut();
    useApp.getState().clearUser();
  },
  async deleteAccount() {
    const client = requireClient();
    // SQL function in supabase/migrations: deletes auth user; likes/saves cascade.
    const { error } = await client.rpc('delete_user');
    if (error) throw error;
    await client.auth.signOut();
    useApp.getState().clearUser();
  },
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
