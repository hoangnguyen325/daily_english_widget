import type { DatabaseAdapter } from '@/data/db';
import {
  ALLOWED_ROTATION_HOURS,
  ALLOWED_SPEECH_ACCENTS,
  ALLOWED_SPEECH_RATES,
  DEFAULT_APP_SETTINGS,
  type AppSettings,
  type SpeechAccent,
  type SpeechRate,
  type WidgetRotationHours,
} from '@/types/learning';

const SETTING_KEYS = {
  widgetRotationHours: 'widget_rotation_hours',
  speechAccent: 'speech_accent',
  speechRate: 'speech_rate',
  dailyGoal: 'daily_goal',
} as const;

const UPSERT_SETTING_SQL = `
INSERT INTO app_settings (key, value) VALUES (?, ?)
ON CONFLICT(key) DO UPDATE SET value = excluded.value;
`;

function parseRotationHours(raw: string | undefined): WidgetRotationHours {
  if (raw === undefined) {
    return DEFAULT_APP_SETTINGS.widgetRotationHours;
  }
  const value = Number(raw);
  return ALLOWED_ROTATION_HOURS.includes(value as WidgetRotationHours)
    ? (value as WidgetRotationHours)
    : DEFAULT_APP_SETTINGS.widgetRotationHours;
}

function parseSpeechAccent(raw: string | undefined): SpeechAccent {
  if (raw === undefined) {
    return DEFAULT_APP_SETTINGS.speechAccent;
  }
  return ALLOWED_SPEECH_ACCENTS.includes(raw as SpeechAccent)
    ? (raw as SpeechAccent)
    : DEFAULT_APP_SETTINGS.speechAccent;
}

function parseSpeechRate(raw: string | undefined): SpeechRate {
  if (raw === undefined) {
    return DEFAULT_APP_SETTINGS.speechRate;
  }
  const value = Number(raw);
  return ALLOWED_SPEECH_RATES.includes(value as SpeechRate)
    ? (value as SpeechRate)
    : DEFAULT_APP_SETTINGS.speechRate;
}

function parseDailyGoal(raw: string | undefined): number {
  if (raw === undefined) {
    return DEFAULT_APP_SETTINGS.dailyGoal;
  }
  const value = Number(raw);
  return Number.isInteger(value) && value > 0 ? value : DEFAULT_APP_SETTINGS.dailyGoal;
}

export class SettingsRepository {
  constructor(private readonly db: DatabaseAdapter) {}

  async getRaw(key: string): Promise<string | null> {
    const row = await this.db.getFirstAsync<{ value: string }>(
      'SELECT value FROM app_settings WHERE key = ?',
      [key],
    );
    return row ? row.value : null;
  }

  async setRaw(key: string, value: string): Promise<void> {
    await this.db.runAsync(UPSERT_SETTING_SQL, [key, value]);
  }

  async getSettings(): Promise<AppSettings> {
    const rows = await this.db.getAllAsync<{ key: string; value: string }>(
      'SELECT key, value FROM app_settings WHERE key IN (?, ?, ?, ?)',
      [
        SETTING_KEYS.widgetRotationHours,
        SETTING_KEYS.speechAccent,
        SETTING_KEYS.speechRate,
        SETTING_KEYS.dailyGoal,
      ],
    );

    const map = new Map<string, string>();
    for (const row of rows) {
      map.set(row.key, row.value);
    }

    return {
      widgetRotationHours: parseRotationHours(map.get(SETTING_KEYS.widgetRotationHours)),
      speechAccent: parseSpeechAccent(map.get(SETTING_KEYS.speechAccent)),
      speechRate: parseSpeechRate(map.get(SETTING_KEYS.speechRate)),
      dailyGoal: parseDailyGoal(map.get(SETTING_KEYS.dailyGoal)),
    };
  }

  async updateSettings(partial: Partial<AppSettings>): Promise<AppSettings> {
    const entries: [string, string][] = [];

    if (
      partial.widgetRotationHours !== undefined &&
      ALLOWED_ROTATION_HOURS.includes(partial.widgetRotationHours)
    ) {
      entries.push([SETTING_KEYS.widgetRotationHours, String(partial.widgetRotationHours)]);
    }
    if (
      partial.speechAccent !== undefined &&
      ALLOWED_SPEECH_ACCENTS.includes(partial.speechAccent)
    ) {
      entries.push([SETTING_KEYS.speechAccent, partial.speechAccent]);
    }
    if (
      partial.speechRate !== undefined &&
      ALLOWED_SPEECH_RATES.includes(partial.speechRate)
    ) {
      entries.push([SETTING_KEYS.speechRate, String(partial.speechRate)]);
    }
    if (
      partial.dailyGoal !== undefined &&
      Number.isInteger(partial.dailyGoal) &&
      partial.dailyGoal > 0
    ) {
      entries.push([SETTING_KEYS.dailyGoal, String(partial.dailyGoal)]);
    }

    if (entries.length > 0) {
      await this.db.withTransactionAsync(async () => {
        for (const [key, value] of entries) {
          await this.db.runAsync(UPSERT_SETTING_SQL, [key, value]);
        }
      });
    }

    return this.getSettings();
  }
}
