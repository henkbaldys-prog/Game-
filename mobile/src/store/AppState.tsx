import React, { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import type { AuthUser } from '../services/auth/authService';
import type { SessionContext } from '../types';
import { appConfig } from '../config/env';

export interface AppState {
  user: AuthUser | null;
  bootstrapped: boolean;
  voiceEnabled: boolean;
  activeGameSlug: string;
  session: SessionContext;
  setBootstrapped: (value: boolean) => void;
  setUser: (user: AuthUser | null) => void;
  setVoiceEnabled: (enabled: boolean) => void;
  setActiveGameSlug: (slug: string) => void;
  patchSession: (patch: Partial<SessionContext>) => void;
  signOutLocal: () => void;
}

const AppStateContext = createContext<AppState | null>(null);

export function defaultSession(slug: string = appConfig.defaultGameSlug): SessionContext {
  return {
    activeGameSlug: slug,
    goals: [],
    notes: [],
  };
}

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [bootstrapped, setBootstrapped] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [activeGameSlug, setActiveGameSlug] = useState<string>(appConfig.defaultGameSlug);
  const [session, setSession] = useState<SessionContext>(defaultSession());

  const value = useMemo<AppState>(
    () => ({
      user,
      bootstrapped,
      voiceEnabled,
      activeGameSlug,
      session,
      setBootstrapped,
      setUser,
      setVoiceEnabled,
      setActiveGameSlug: (slug: string) => {
        setActiveGameSlug(slug);
        setSession((prev) => ({ ...prev, activeGameSlug: slug }));
      },
      patchSession: (patch) => setSession((prev) => ({ ...prev, ...patch })),
      signOutLocal: () => {
        setUser(null);
        setSession(defaultSession(activeGameSlug));
      },
    }),
    [user, bootstrapped, voiceEnabled, activeGameSlug, session],
  );

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState(): AppState {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error('useAppState must be used within AppStateProvider');
  return ctx;
}
