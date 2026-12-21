import 'expo-sqlite/localStorage/install';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AppState } from 'react-native';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** True once EXPO_PUBLIC_SUPABASE_URL / _PUBLISHABLE_KEY are set in .env. */
export const isSupabaseConfigured = Boolean(url && key);

/**
 * Sign-in (and everything that needs it: sync, Read Together) is paused for now.
 * Everything is saved on the phone. Flip to true to bring accounts back.
 */
const ACCOUNTS_ENABLED = false;
export const accountsOn = isSupabaseConfigured && ACCOUNTS_ENABLED;

/**
 * Supabase client, or null when not configured. The app still works without it:
 * the reels feed falls back to placeholder reels and likes/saves stay on-device.
 */
export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(url!, key!, {
      auth: {
        storage: localStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
        // Email links come back to the app with ?code=…, exchanged in app/auth-callback.tsx.
        flowType: 'pkce',
      },
    })
  : null;

if (supabase) {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}
