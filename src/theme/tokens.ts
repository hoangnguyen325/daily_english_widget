/**
 * Design tokens shared by every screen.
 * The SwiftUI widget (targets/widget/WidgetTheme.swift) mirrors these values
 * so the app and the widget look consistent.
 */
export const colors = {
  background: '#F8F8F7',
  surface: '#FFFFFF',
  border: '#E7E6E2',
  textPrimary: '#141413',
  textSecondary: '#666661',
  textTertiary: '#9A9993',
  accent: '#141413',
  learned: '#5E7A65',
  learnedSoft: '#EAF0EB',
  favorite: '#B7832F',
  favoriteSoft: '#F6EEDF',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
} as const;

export const typography = {
  display: { fontSize: 34, fontWeight: '700', letterSpacing: -0.5 },
  title: { fontSize: 22, fontWeight: '600', letterSpacing: -0.2 },
  body: { fontSize: 16, fontWeight: '400', lineHeight: 24 },
  bodyStrong: { fontSize: 16, fontWeight: '600', lineHeight: 24 },
  caption: { fontSize: 13, fontWeight: '400', lineHeight: 18 },
  label: { fontSize: 12, fontWeight: '600', letterSpacing: 0.6 },
} as const;

export type ColorToken = keyof typeof colors;
