import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { appConfig } from '../../config/env';

let supabase: SupabaseClient | null = null;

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
