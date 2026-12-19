import { initializeDatabase } from '@/data/db';
import { DailySetRepository } from '@/data/repositories/dailySetRepository';
import { ProgressRepository } from '@/data/repositories/progressRepository';
import { WordRepository } from '@/data/repositories/wordRepository';
import { SEED_WORDS } from '@/data/seed';
import { DailySetService } from '@/services/dailySetService';

import { createInMemoryDatabase, type InMemorySqliteHandle } from './helpers/inMemorySqlite';

jest.mock('expo-sqlite', () => ({
  openDatabaseAsync: jest.fn(),
}));

describe('DailySetService', () => {
  let handle: InMemorySqliteHandle;
  let wordRepo: WordRepository;
  let progressRepo: ProgressRepository;
  let dailySetRepo: DailySetRepository;
  let service: DailySetService;

  beforeEach(async () => {
    handle = createInMemoryDatabase();
    await initializeDatabase(handle.adapter);
    wordRepo = new WordRepository(handle.adapter);
    progressRepo = new ProgressRepository(handle.adapter);
    dailySetRepo = new DailySetRepository(handle.adapter);
    service = new DailySetService(wordRepo, dailySetRepo);
  });

  afterEach(() => {
    handle.close();
  });

  it('creates a 5-word set balanced across 5 distinct topics and returns it idempotently', async () => {
    const first = await service.getOrCreateDailySet('2026-12-19');
    expect(first.totalCount).toBe(5);
    expect(first.learnedCount).toBe(0);
    expect(first.isAllMastered).toBe(false);
    expect(new Set(first.words.map((word) => word.topic)).size).toBe(5);

    const second = await service.getOrCreateDailySet('2026-12-19');
    expect(second.words.map((word) => word.id)).toEqual(first.words.map((word) => word.id));
  });

  it('never repeats learned words and prioritizes fresh unlearned words on subsequent days', async () => {
    const day1 = await service.getOrCreateDailySet('2026-12-19');
    const learnedOnDay1 = day1.words.slice(0, 3);
    for (const word of learnedOnDay1) {
      await progressRepo.setLearned(word.id, true, '2026-12-19T09:00:00.000Z');
    }

    const day2 = await service.getOrCreateDailySet('2026-12-20');
    const day1Ids = new Set(day1.words.map((word) => word.id));
    expect(day2.words).toHaveLength(5);
    for (const word of day2.words) {
      expect(day1Ids.has(word.id)).toBe(false);
      expect(word.isLearned).toBe(false);
    }
  });

  it('handles fewer than 5 unlearned words and full mastery gracefully', async () => {
    for (const word of SEED_WORDS.slice(0, 497)) {
      await progressRepo.setLearned(word.id, true, '2026-12-19T08:00:00.000Z');
    }

    const partial = await service.getOrCreateDailySet('2026-12-19');
    expect(partial.totalCount).toBe(3);
    expect(partial.isAllMastered).toBe(false);

    for (const word of SEED_WORDS.slice(497)) {
      await progressRepo.setLearned(word.id, true, '2026-12-19T09:00:00.000Z');
    }

    const mastered = await service.getOrCreateDailySet('2026-12-20');
    expect(mastered.totalCount).toBe(0);
    expect(mastered.words).toEqual([]);
    expect(mastered.isAllMastered).toBe(true);
  });

  it('swaps a single word with a different unlearned word at the same position', async () => {
    const initial = await service.getOrCreateDailySet('2026-12-19');
    const targetId = initial.words[2].id;

    const updated = await service.swapWordInDailySet('2026-12-19', targetId);
    expect(updated.words).toHaveLength(5);
    expect(updated.words.some((word) => word.id === targetId)).toBe(false);
    expect(updated.words[0].id).toBe(initial.words[0].id);
    expect(updated.words[1].id).toBe(initial.words[1].id);
    expect(updated.words[3].id).toBe(initial.words[3].id);
    expect(updated.words[4].id).toBe(initial.words[4].id);
  });

  it('preserves learned words when regenerating today’s daily set', async () => {
    const initial = await service.getOrCreateDailySet('2026-12-19');
    const keptLearnedIds = [initial.words[0].id, initial.words[1].id];
    const replacedIds = new Set(initial.words.slice(2).map((word) => word.id));

    for (const id of keptLearnedIds) {
      await progressRepo.setLearned(id, true, '2026-12-19T09:00:00.000Z');
    }

    const regenerated = await service.regenerateDailySet('2026-12-19');
    expect(regenerated.totalCount).toBe(5);
    expect(regenerated.learnedCount).toBe(2);
    expect(regenerated.words.slice(0, 2).map((word) => word.id)).toEqual(keptLearnedIds);
    for (const word of regenerated.words.slice(2)) {
      expect(replacedIds.has(word.id)).toBe(false);
      expect(word.isLearned).toBe(false);
    }
  });

  it('previews upcoming days without writing to SQLite or overlapping', async () => {
    const today = await service.getOrCreateDailySet('2026-12-19');
    const preview = await service.previewUpcomingSets('2026-12-19', 3);

    expect(preview.map((item) => item.date)).toEqual([
      '2026-12-20',
      '2026-12-21',
      '2026-12-22',
    ]);

    const seen = new Set(today.words.map((word) => word.id));
    for (const day of preview) {
      expect(day.words).toHaveLength(5);
      for (const word of day.words) {
        expect(seen.has(word.id)).toBe(false);
        seen.add(word.id);
      }
    }

    expect(await dailySetRepo.getByDate('2026-12-20')).toEqual([]);
    expect(await dailySetRepo.getByDate('2026-12-21')).toEqual([]);
    expect(await dailySetRepo.getByDate('2026-12-22')).toEqual([]);
  });
});
