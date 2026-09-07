import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { appConfig } from '../../config/env';

let supabase: SupabaseClient | null = null;

/**
 * Shared Supabase browser/mobile client.
 * Uses the project URL + publishable/anon key from env (never the secret key).
 */
export function getSupabase(): SupabaseClient | null {
  if (!appConfig.hasSupabase) return null;
  if (!supabase) {
    supabase = createClient(appConfig.supabaseUrl, appConfig.supabaseAnonKey, {
      auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    });
  }
  return supabase;
}

/** Lightweight connectivity check against Auth health + REST. */
export async function verifySupabaseConnection(): Promise<{
  ok: boolean;
  hasClient: boolean;
  authHealthy: boolean;
  restReachable: boolean;
  message: string;
}> {
  const client = getSupabase();
  if (!client || !appConfig.hasSupabase) {
    return {
      ok: false,
      hasClient: false,
      authHealthy: false,
      restReachable: false,
      message: 'Supabase is not configured (missing URL or public key).',
    };
  }

  const base = appConfig.supabaseUrl.replace(/\/$/, '');
  const key = appConfig.supabaseAnonKey;

  let authHealthy = false;
  let restReachable = false;

  try {
    const authRes = await fetch(`${base}/auth/v1/health`, {
      headers: { apikey: key },
    });
    authHealthy = authRes.ok;
  } catch {
    authHealthy = false;
  }

  try {
    const restRes = await fetch(`${base}/rest/v1/`, {
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
      },
    });
    // 200 or schema response; 401/403 still means the project is reachable
    restReachable = restRes.status > 0 && restRes.status < 500;
  } catch {
    restReachable = false;
  }

  const ok = authHealthy || restReachable;
  return {
    ok,
    hasClient: true,
    authHealthy,
    restReachable,
    message: ok
      ? 'Connected to Supabase successfully.'
      : 'Could not reach Supabase Auth/REST with the configured public key.',
  };
}
