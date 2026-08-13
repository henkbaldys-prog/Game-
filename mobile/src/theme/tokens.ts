/**
 * Design tokens — Jarvis-inspired HUD.
 * Deep navy/charcoal base with cyan signal accents (not purple glow).
 */
export const colors = {
  bg: '#05080F',
  bgElevated: '#0B1220',
  bgPanel: '#101A2C',
  bgSoft: '#152238',
  border: 'rgba(94, 234, 212, 0.18)',
  borderStrong: 'rgba(94, 234, 212, 0.35)',
  cyan: '#5EEAD4',
  cyanDim: '#2DD4BF',
  cyanMuted: 'rgba(94, 234, 212, 0.55)',
  amber: '#F5B942',
  danger: '#F87171',
  success: '#34D399',
  text: '#E8EEF8',
  textMuted: '#8B9BB8',
  textDim: '#5C6B86',
  userBubble: '#16324A',
  aiBubble: '#0F1B2E',
  overlay: 'rgba(5, 8, 15, 0.72)',
  micIdle: '#152238',
  micActive: '#0F766E',
  gridLine: 'rgba(94, 234, 212, 0.06)',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const radii = {
  sm: 8,
  md: 14,
  lg: 22,
  pill: 999,
} as const;

export const typography = {
  brand: 'Orbitron_700Bold',
  brandRegular: 'Orbitron_500Medium',
  body: 'Rajdhani_500Medium',
  bodyBold: 'Rajdhani_700Bold',
  bodyLight: 'Rajdhani_400Regular',
} as const;

export const motion = {
  fast: 180,
  normal: 280,
  slow: 480,
} as const;

export const theme = {
  colors,
  spacing,
  radii,
  typography,
  motion,
} as const;

export type Theme = typeof theme;
