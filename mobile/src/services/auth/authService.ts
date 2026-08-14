import { getSupabase } from '../supabase/client';

export type AuthUser = {
  id: string;
  email: string;
  displayName: string;
};

const DEMO_USER: AuthUser = {
  id: 'demo-user',
  email: 'coach@demo.local',
  displayName: 'Commander',
};

export async function signIn(email: string, password: string): Promise<AuthUser> {
  const supabase = getSupabase();
  if (!supabase) {
    if (!email.trim()) throw new Error('Email is required');
    return { ...DEMO_USER, email, displayName: email.split('@')[0] || 'Commander' };
  }

  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return {
    id: data.user.id,
    email: data.user.email ?? email,
    displayName:
      (data.user.user_metadata?.display_name as string | undefined) ??
      email.split('@')[0],
  };
}

export async function signUp(
  email: string,
  password: string,
  displayName: string,
): Promise<AuthUser> {
  const supabase = getSupabase();
  if (!supabase) {
    return { ...DEMO_USER, email, displayName: displayName || 'Commander' };
  }

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { display_name: displayName } },
  });
  if (error) throw error;
  if (!data.user) throw new Error('Signup failed');
  return {
    id: data.user.id,
    email: data.user.email ?? email,
    displayName,
  };
}

export async function signOut(): Promise<void> {
  const supabase = getSupabase();
  if (supabase) await supabase.auth.signOut();
}

export async function getSessionUser(): Promise<AuthUser | null> {
  const supabase = getSupabase();
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  const user = data.session?.user;
  if (!user) return null;
  return {
    id: user.id,
    email: user.email ?? '',
    displayName:
      (user.user_metadata?.display_name as string | undefined) ??
      user.email?.split('@')[0] ??
      'Player',
  };
}

export function continueAsGuest(): AuthUser {
  return { ...DEMO_USER };
}
