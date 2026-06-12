import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';

/** Strip whitespace, accidental quotes, and trailing slashes from .env values. */
function clean(v: string | undefined): string {
  return (v ?? '').trim().replace(/^['"]+|['"]+$/g, '').replace(/\/+$/, '');
}

const url = clean(process.env.EXPO_PUBLIC_SUPABASE_URL);
const anonKey = clean(process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY);

/** Human-readable description of what's wrong with the env config, or null if OK. */
export const configProblem: string | null = (() => {
  if (!url && !anonKey) return 'Missing .env: copy .env.example to .env and fill in your Supabase keys.';
  if (!url) return 'EXPO_PUBLIC_SUPABASE_URL is empty in .env.';
  if (!anonKey) return 'EXPO_PUBLIC_SUPABASE_ANON_KEY is empty in .env.';
  if (url.includes('supabase.com'))
    return 'EXPO_PUBLIC_SUPABASE_URL looks like a dashboard URL. Use the Project URL from Settings -> API (https://<ref>.supabase.co).';
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.(co|in|red)$/.test(url))
    return `EXPO_PUBLIC_SUPABASE_URL looks wrong (${url}). Expected exactly https://<project-ref>.supabase.co with nothing after .co.`;
  if (url.includes('YOUR_PROJECT') || anonKey.includes('YOUR_'))
    return '.env still contains placeholder values. Fill in your real Supabase URL and anon key.';
  return null;
})();

export const isConfigured = configProblem === null;

export const supabase = createClient(
  isConfigured ? url : 'https://placeholder.supabase.co',
  isConfigured ? anonKey : 'placeholder',
  {
    auth: {
      storage: Platform.OS === 'web' ? undefined : AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  }
);
