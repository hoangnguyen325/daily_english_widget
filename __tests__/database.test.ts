import { initializeDatabase } from '@/data/db';
import { DailySetRepository } from '@/data/repositories/dailySetRepository';
import { ProgressRepository } from '@/data/repositories/progressRepository';
import { SettingsRepository } from '@/data/repositories/settingsRepository';
import { WordRepository } from '@/data/repositories/wordRepository';
import { SEED_WORDS } from '@/data/seed';
import { DEFAULT_APP_SETTINGS } from '@/types/learning';
import { TOPICS } from '@/types/vocabulary';

import { createInMemoryDatabase, type InMemorySqliteHandle } from './helpers/inMemorySqlite';

jest.mock('expo-sqlite', () => ({
  openDatabaseAsync: jest.fn(),
}));

describe('SQLite database and repositories', () => {
  let handle: InMemorySqliteHandle;
  let wordRepo: WordRepository;
  let progressRepo: ProgressRepository;
  let dailySetRepo: DailySetRepository;
  let settingsRepo: SettingsRepository;

  beforeEach(async () => {
    handle = createInMemoryDatabase();
    await initializeDatabase(handle.adapter);
    wordRepo = new WordRepository(handle.adapter);
    progressRepo = new ProgressRepository(handle.adapter);
    dailySetRepo = new DailySetRepository(handle.adapter);
    settingsRepo = new SettingsRepository(handle.adapter);
  });

  afterEach(() => {
    handle.close();
  });

  it('seeds all 500 B1 words idempotently', async () => {
    expect(await wordRepo.getCount()).toBe(500);
    await initializeDatabase(handle.adapter);
    expect(await wordRepo.getCount()).toBe(500);
  });

  it('preserves user progress and daily sets when re-seeding a newer seed version', async () => {
    const sample = SEED_WORDS[0];
    await progressRepo.setLearned(sample.id, true, '2026-12-19T08:00:00.000Z');
    await progressRepo.setFavorite(sample.id, true, '2026-12-19T08:05:00.000Z');
    await dailySetRepo.saveSet('2026-12-19', [sample.id], '2026-12-19T07:00:00.000Z');

    const updatedWords = SEED_WORDS.map((word) =>
      word.id === sample.id ? { ...word, meaningVi: 'nghĩa đã cập nhật' } : word,
    );

    await initializeDatabase(handle.adapter, updatedWords, 2);

    const reloaded = await wordRepo.getWordById(sample.id);
    expect(reloaded?.meaningVi).toBe('nghĩa đã cập nhật');
    expect(reloaded?.isLearned).toBe(true);
    expect(reloaded?.isFavorite).toBe(true);

    const dayWords = await dailySetRepo.getByDate('2026-12-19');
    expect(dayWords.map((word) => word.id)).toEqual([sample.id]);
    expect(await settingsRepo.getRaw('seed_version')).toBe('2');
  });

  it('filters words by topic, status, and Vietnamese diacritics', async () => {
    const target = SEED_WORDS.find((word) => word.word === 'academic')!;
    const favorite = SEED_WORDS.find((word) => word.word === 'scholarship')!;

    await progressRepo.setLearned(target.id, true, '2026-12-19T08:00:00.000Z');
    await progressRepo.setFavorite(favorite.id, true, '2026-12-19T08:10:00.000Z');

    const educationWords = await wordRepo.getAllWords({ topic: 'education' });
    expect(educationWords).toHaveLength(63);

    const learnedWords = await wordRepo.getAllWords({ status: 'learned' });
    expect(learnedWords.map((word) => word.id)).toEqual([target.id]);

    const favorites = await wordRepo.getAllWords({ status: 'favorites' });
    expect(favorites.map((word) => word.id)).toEqual([favorite.id]);

    const unlearnedEducation = await wordRepo.getAllWords({
      topic: 'education',
      status: 'unlearned',
    });
    expect(unlearnedEducation).toHaveLength(62);

    const viMatches = await wordRepo.getAllWords({ query: 'học bổng' });
    expect(viMatches.some((word) => word.id === favorite.id)).toBe(true);

    const enMatches = await wordRepo.getAllWords({ query: 'ACADE' });
    expect(enMatches.map((word) => word.id)).toEqual([target.id]);

    expect(await wordRepo.getWordsByIds([])).toEqual([]);
    const subset = await wordRepo.getWordsByIds([target.id, favorite.id]);
    expect(subset).toHaveLength(2);
  });

  it('keeps learned, favorite, and view counters independent', async () => {
    const wordId = SEED_WORDS[0].id;

    await progressRepo.recordView(wordId, '2026-12-19T07:00:00.000Z');
    await progressRepo.setFavorite(wordId, true, '2026-12-19T07:05:00.000Z');
    await progressRepo.setLearned(wordId, true, '2026-12-19T07:10:00.000Z');
    await progressRepo.recordView(wordId, '2026-12-19T07:15:00.000Z');

    let progress = await progressRepo.getByWordId(wordId);
    expect(progress).toEqual({
      wordId,
      isLearned: true,
      learnedAt: '2026-12-19T07:10:00.000Z',
      isFavorite: true,
      favoritedAt: '2026-12-19T07:05:00.000Z',
      reviewCount: 2,
      lastViewedAt: '2026-12-19T07:15:00.000Z',
    });

    await progressRepo.setLearned(wordId, false, '2026-12-19T07:20:00.000Z');
    progress = await progressRepo.getByWordId(wordId);
    expect(progress?.isLearned).toBe(false);
    expect(progress?.learnedAt).toBeNull();
    expect(progress?.isFavorite).toBe(true);
    expect(progress?.reviewCount).toBe(2);

    await progressRepo.setFavorite(wordId, false, '2026-12-19T07:25:00.000Z');
    expect(await progressRepo.getFavorites()).toEqual([]);
  });

  it('aggregates counts across all 8 topics', async () => {
    const eduWord = SEED_WORDS.find((word) => word.topic === 'education')!;
    const workWord = SEED_WORDS.find((word) => word.topic === 'work')!;

    await progressRepo.setLearned(eduWord.id, true, '2026-12-19T08:00:00.000Z');
    await progressRepo.setFavorite(eduWord.id, true, '2026-12-19T08:00:00.000Z');
    await progressRepo.setLearned(workWord.id, true, '2026-12-19T08:00:00.000Z');

    const counts = await progressRepo.getTopicCounts();
    expect(counts.map((item) => item.topic)).toEqual([...TOPICS]);
    expect(counts.find((item) => item.topic === 'education')).toMatchObject({
      learnedCount: 1,
      favoriteCount: 1,
      totalCount: 63,
    });
    expect(counts.find((item) => item.topic === 'work')).toMatchObject({
      learnedCount: 1,
      favoriteCount: 0,
      totalCount: 63,
    });
  });

  it('reads defaults and validates persisted settings updates', async () => {
    expect(await settingsRepo.getSettings()).toEqual(DEFAULT_APP_SETTINGS);

    const updated = await settingsRepo.updateSettings({
      widgetRotationHours: 6,
      speechAccent: 'en-GB',
      speechRate: 0.75,
      dailyGoal: 5,
    });
    expect(updated).toEqual({
      widgetRotationHours: 6,
      speechAccent: 'en-GB',
      speechRate: 0.75,
      dailyGoal: 5,
    });

    await settingsRepo.setRaw('widget_rotation_hours', '99');
    await settingsRepo.setRaw('speech_accent', 'fr-FR');
    const sanitized = await settingsRepo.getSettings();
    expect(sanitized.widgetRotationHours).toBe(DEFAULT_APP_SETTINGS.widgetRotationHours);
    expect(sanitized.speechAccent).toBe(DEFAULT_APP_SETTINGS.speechAccent);
    expect(sanitized.speechRate).toBe(0.75);
  });
});
