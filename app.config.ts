import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Single source of truth for native identifiers.
 *
 * - The main app and the Widget Extension share data through the App Group below.
 * - `@bacons/apple-targets` mirrors `ios.entitlements['com.apple.security.application-groups']`
 *   into the widget target, so both targets always use the same group.
 * - The runtime JS code reads these values from `extra` (see src/shared/appIdentifiers.ts).
 */
export const IDENTIFIERS = {
  bundleIdentifier: 'com.dailyenglishwidget.app',
  widgetBundleIdentifier: 'com.dailyenglishwidget.app.widget',
  appGroup: 'group.com.dailyenglishwidget.app',
  scheme: 'dailyenglishwidget',
  widgetKind: 'DailyEnglishWidget',
} as const;

/** Apple Developer Team ID (10 chars). Required by the widget target for signing. */
const appleTeamId = process.env.APPLE_TEAM_ID || undefined;

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'Daily English',
  slug: 'daily-english-widget',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  scheme: IDENTIFIERS.scheme,
  userInterfaceStyle: 'light',
  ios: {
    bundleIdentifier: IDENTIFIERS.bundleIdentifier,
    supportsTablet: false,
    ...(appleTeamId ? { appleTeamId } : {}),
    entitlements: {
      'com.apple.security.application-groups': [IDENTIFIERS.appGroup],
    },
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false,
    },
  },
  android: {
    package: 'com.dailyenglishwidget.app',
    adaptiveIcon: {
      backgroundColor: '#F8F8F7',
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
  },
  plugins: ['expo-router', 'expo-sqlite', 'expo-asset', 'expo-font', '@bacons/apple-targets'],
  experiments: {
    typedRoutes: true,
  },
  extra: {
    appGroup: IDENTIFIERS.appGroup,
    widgetKind: IDENTIFIERS.widgetKind,
  },
});
