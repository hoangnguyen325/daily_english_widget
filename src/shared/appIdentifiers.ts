import Constants from 'expo-constants';

type AppExtra = {
  appGroup?: string;
  widgetKind?: string;
};

const extra = (Constants.expoConfig?.extra ?? {}) as AppExtra;

/**
 * Native identifiers exposed to JS through `app.config.ts > extra`.
 * Used by the shared data layer to write into the App Group container
 * and to reload the correct widget kind.
 */
export const appIdentifiers = {
  appGroup: extra.appGroup ?? 'group.com.dailyenglishwidget.app',
  widgetKind: extra.widgetKind ?? 'DailyEnglishWidget',
} as const;
