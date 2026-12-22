import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

// The Supabase URL and publishable key are public client configuration.
// RLS protects user data. Never place Gemini or service-role secrets here.
const url =
  process.env.EXPO_PUBLIC_SUPABASE_URL ??
  'https://lrpegkpfzxsqawzgvcac.supabase.co';
const publishableKey =
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ??
  'sb_publishable_ibsJ8nWAX5PzzyahJ6h51w_DJqLnwz6';

export const isSupabaseConfigured = Boolean(url && publishableKey);
export const supabase = isSupabaseConfigured
  ? createClient(url, publishableKey, {
      auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    })
  : null;

// React Native does not have a browser tab lifecycle. Explicitly pause token refresh
// while the app is backgrounded and resume it when the app becomes active.
if (supabase) {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}
