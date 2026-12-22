import AsyncStorage from '@react-native-async-storage/async-storage';
import {AppState, Platform} from 'react-native';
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

// Supabase cannot infer native app foreground state. Keep refresh active only while visible.
// Register once at module scope so all screens share the same client lifecycle.
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') {
      void supabase?.auth.startAutoRefresh();
    } else {
      void supabase?.auth.stopAutoRefresh();
    }
  });
}
