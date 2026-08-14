import Constants from 'expo-constants';

type Extra = {
  supabaseUrl?: string;
  supabaseAnonKey?: string;
  supabasePublishableKey?: string;
  openaiApiKey?: string;
  demoMode?: boolean;
};

const extra = (Constants.expoConfig?.extra ?? {}) as Extra;

const supabaseUrl =
  process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() || extra.supabaseUrl?.trim() || '';

/** Prefer publishable key (new Supabase format); fall back to legacy anon JWT name. */
const supabaseKey =
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
  extra.supabasePublishableKey?.trim() ||
  extra.supabaseAnonKey?.trim() ||
  '';

const env = {
  supabaseUrl,
  /** Public client key (publishable or anon) — never a secret/service-role key. */
  supabaseAnonKey: supabaseKey,
  openaiApiKey: process.env.EXPO_PUBLIC_OPENAI_API_KEY ?? extra.openaiApiKey ?? '',
};

export const appConfig = {
  appName: 'Game AI Coach',
  defaultGameSlug: 'wardogs',
  openaiModel: 'gpt-4o-mini',
  visionModel: 'gpt-4o-mini',
  whisperModel: 'whisper-1',
  embeddingModel: 'text-embedding-3-small',
  ...env,
  get isDemoMode() {
    const forced = process.env.EXPO_PUBLIC_DEMO_MODE ?? extra.demoMode;
    if (forced === true || forced === 'true') return true;
    if (forced === false || forced === 'false') return false;
    return !env.openaiApiKey;
  },
  get hasSupabase() {
    return Boolean(env.supabaseUrl && env.supabaseAnonKey);
  },
} as const;
