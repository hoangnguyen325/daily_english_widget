import * as SQLite from 'expo-sqlite';
import type { SQLiteDatabase } from 'expo-sqlite';

import { SEED_VERSION, SEED_WORDS } from '@/data/seed';
import type { Word } from '@/types/vocabulary';

export const DATABASE_NAME = 'daily_english_widget.db';
export const SCHEMA_VERSION = 1;

export type SqlBindValue = string | number | null | Uint8Array;

export interface DatabaseRunResult {
  changes: number;
  lastInsertRowId: number;
}

/**
 * Minimal async SQLite interface shared by `expo-sqlite` in production
 * and `node:sqlite` in Jest tests so queries run against real SQLite 3.
 */
export interface DatabaseAdapter {
  execAsync(source: string): Promise<void>;
  runAsync(source: string, params?: SqlBindValue[]): Promise<DatabaseRunResult>;
  getFirstAsync<T>(source: string, params?: SqlBindValue[]): Promise<T | null>;
  getAllAsync<T>(source: string, params?: SqlBindValue[]): Promise<T[]>;
  withTransactionAsync(task: () => Promise<void>): Promise<void>;
}

export function wrapExpoDatabase(db: SQLiteDatabase): DatabaseAdapter {
  return {
    execAsync: (source) => db.execAsync(source),
    runAsync: (source, params = []) => db.runAsync(source, params),
    getFirstAsync: <T>(source: string, params: SqlBindValue[] = []) =>
      db.getFirstAsync<T>(source, params),
    getAllAsync: <T>(source: string, params: SqlBindValue[] = []) =>
      db.getAllAsync<T>(source, params),
    withTransactionAsync: (task) => db.withTransactionAsync(task),
  };
}

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS words (
  id TEXT PRIMARY KEY NOT NULL,
  word TEXT NOT NULL UNIQUE,
  phonetic TEXT NOT NULL,
  part_of_speech TEXT NOT NULL,
  meaning_vi TEXT NOT NULL,
  example_en TEXT NOT NULL,
  example_vi TEXT NOT NULL,
  topic TEXT NOT NULL,
  level TEXT NOT NULL DEFAULT 'B1',
  sort_order INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_words_topic ON words(topic);
CREATE INDEX IF NOT EXISTS idx_words_sort_order ON words(sort_order);

CREATE TABLE IF NOT EXISTS user_progress (
  word_id TEXT PRIMARY KEY NOT NULL REFERENCES words(id) ON DELETE CASCADE,
  is_learned INTEGER NOT NULL DEFAULT 0 CHECK (is_learned IN (0, 1)),
  learned_at TEXT,
  is_favorite INTEGER NOT NULL DEFAULT 0 CHECK (is_favorite IN (0, 1)),
  favorited_at TEXT,
  review_count INTEGER NOT NULL DEFAULT 0,
  last_viewed_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_user_progress_learned ON user_progress(is_learned);
CREATE INDEX IF NOT EXISTS idx_user_progress_favorite ON user_progress(is_favorite);

CREATE TABLE IF NOT EXISTS daily_sets (
  date TEXT NOT NULL,
  word_id TEXT NOT NULL REFERENCES words(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (date, word_id)
);

CREATE INDEX IF NOT EXISTS idx_daily_sets_date_pos ON daily_sets(date, position);
CREATE INDEX IF NOT EXISTS idx_daily_sets_word_id ON daily_sets(word_id);

CREATE TABLE IF NOT EXISTS app_settings (
  key TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL
);
`;

const UPSERT_WORD_SQL = `
INSERT INTO words (
  id, word, phonetic, part_of_speech, meaning_vi, example_en, example_vi, topic, level, sort_order
) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
ON CONFLICT(id) DO UPDATE SET
  word = excluded.word,
  phonetic = excluded.phonetic,
  part_of_speech = excluded.part_of_speech,
  meaning_vi = excluded.meaning_vi,
  example_en = excluded.example_en,
  example_vi = excluded.example_vi,
  topic = excluded.topic,
  level = excluded.level,
  sort_order = excluded.sort_order;
`;

const UPSERT_SETTING_SQL = `
INSERT INTO app_settings (key, value) VALUES (?, ?)
ON CONFLICT(key) DO UPDATE SET value = excluded.value;
`;

/**
 * Applies pragmas, creates/migrates schema, and transactionally seeds vocabulary.
 * Uses `ON CONFLICT(id) DO UPDATE` so updates never cascade-delete user progress.
 */
export async function initializeDatabase(
  db: DatabaseAdapter,
  seedWords: readonly Word[] = SEED_WORDS,
  seedVersion: number = SEED_VERSION,
): Promise<void> {
  await db.execAsync('PRAGMA foreign_keys = ON;');
  await db.execAsync('PRAGMA journal_mode = WAL;');
  await db.execAsync(SCHEMA_SQL);

  const versionRow = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM app_settings WHERE key = ?',
    ['seed_version'],
  );
  const countRow = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) AS count FROM words',
  );

  const storedSeedVersion = versionRow ? Number(versionRow.value) : null;
  const wordCount = countRow ? Number(countRow.count) : 0;

  if (storedSeedVersion !== seedVersion || wordCount < seedWords.length) {
    await db.withTransactionAsync(async () => {
      for (let i = 0; i < seedWords.length; i += 1) {
        const entry = seedWords[i];
        await db.runAsync(UPSERT_WORD_SQL, [
          entry.id,
          entry.word,
          entry.phonetic,
          entry.partOfSpeech,
          entry.meaningVi,
          entry.exampleEn,
          entry.exampleVi,
          entry.topic,
          entry.level,
          i,
        ]);
      }

      await db.runAsync(UPSERT_SETTING_SQL, ['seed_version', String(seedVersion)]);
      await db.runAsync(UPSERT_SETTING_SQL, ['schema_version', String(SCHEMA_VERSION)]);
    });
  }
}

let dbPromise: Promise<DatabaseAdapter> | null = null;
let testDatabase: DatabaseAdapter | null = null;

/** Overrides the singleton database instance for isolated unit tests. */
export function setDatabaseForTesting(db: DatabaseAdapter | null): void {
  testDatabase = db;
  dbPromise = null;
}

/** Lazily opens, wraps, and initializes the app SQLite database once. */
export function getDatabase(): Promise<DatabaseAdapter> {
  if (testDatabase) {
    return Promise.resolve(testDatabase);
  }
  if (!dbPromise) {
    dbPromise = (async () => {
      const nativeDb = await SQLite.openDatabaseAsync(DATABASE_NAME);
      const adapter = wrapExpoDatabase(nativeDb);
      await initializeDatabase(adapter);
      return adapter;
    })().catch((error: unknown) => {
      dbPromise = null;
      throw error;
    });
  }
  return dbPromise;
}
