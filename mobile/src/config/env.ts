import Constants from 'expo-constants';

type Extra = {
  supabaseUrl?: string;
  supabaseAnonKey?: string;
  openaiApiKey?: string;
  demoMode?: boolean;
};

const extra = (Constants.expoConfig?.extra ?? {}) as Extra;

const env = {
  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL ?? extra.supabaseUrl ?? '',
  supabaseAnonKey:
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? extra.supabaseAnonKey ?? '',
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
