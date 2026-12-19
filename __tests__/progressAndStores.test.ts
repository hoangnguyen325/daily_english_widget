import * as Speech from 'expo-speech';

import { initializeDatabase } from '@/data/db';
import { onDataMutated, resetServicesForTesting } from '@/services/container';
import { calculateStreakDays } from '@/services/progressService';
import { speakSlow, speakText, stopSpeaking } from '@/services/speechService';
import {
  bootstrapApp,
  recordWordViewed,
  toggleWordFavorite,
  toggleWordLearned,
} from '@/store/learningActions';
import { useDailySetStore } from '@/store/useDailySetStore';
import { useSettingsStore } from '@/store/useSettingsStore';
import { filterWords, useVocabularyStore } from '@/store/useVocabularyStore';
import { toLocalDateKeyFromIso } from '@/utils/date';

import { createInMemoryDatabase, type InMemorySqliteHandle } from './helpers/inMemorySqlite';

jest.mock('expo-sqlite', () => ({
  openDatabaseAsync: jest.fn(),
}));

jest.mock('expo-speech', () => ({
  speak: jest.fn(),
  stop: jest.fn(() => Promise.resolve()),
  isSpeakingAsync: jest.fn(() => Promise.resolve(false)),
}));

describe('calculateStreakDays', () => {
  it('handles empty, active today, active yesterday, and broken streaks', () => {
    expect(calculateStreakDays([], '2026-12-19')).toBe(0);
    expect(calculateStreakDays(['2026-12-19'], '2026-12-19')).toBe(1);
    expect(
      calculateStreakDays(
        ['2026-12-17', '2026-12-18', '2026-12-19', '2026-12-19'],
        '2026-12-19',
      ),
    ).toBe(3);
    expect(calculateStreakDays(['2026-12-17', '2026-12-18'], '2026-12-19')).toBe(2);
    expect(calculateStreakDays(['2026-12-15', '2026-12-16'], '2026-12-19')).toBe(0);
  });
});

describe('speechService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('stops existing speech before speaking with configured accent and rate', async () => {
    const mockedStop = Speech.stop as jest.Mock;
    const mockedSpeak = Speech.speak as jest.Mock;

    await speakText('academic', { accent: 'en-GB', rate: 1.0 });
    expect(mockedStop).toHaveBeenCalledTimes(1);
    expect(mockedSpeak).toHaveBeenCalledWith(
      'academic',
      expect.objectContaining({
        language: 'en-GB',
        rate: 1.0,
        pitch: 1.0,
        useApplicationAudioSession: false,
      }),
    );
    expect(mockedStop.mock.invocationCallOrder[0]).toBeLessThan(
      mockedSpeak.mock.invocationCallOrder[0],
    );

    await speakSlow('certificate', 'en-US');
    expect(mockedSpeak).toHaveBeenLastCalledWith(
      'certificate',
      expect.objectContaining({ language: 'en-US', rate: 0.75 }),
    );

    await stopSpeaking();
    expect(mockedStop).toHaveBeenCalledTimes(3);
  });
});

describe('Zustand stores and learningActions', () => {
  let handle: InMemorySqliteHandle;
  let unsubscribeMutation: (() => void) | undefined;
  let mutationCount = 0;

  beforeEach(async () => {
    handle = createInMemoryDatabase();
    await initializeDatabase(handle.adapter);
    await resetServicesForTesting(handle.adapter);
    useVocabularyStore.getState().reset();
    useDailySetStore.getState().reset();
    useSettingsStore.getState().reset();
    mutationCount = 0;
    unsubscribeMutation = onDataMutated(() => {
      mutationCount += 1;
    });
  });

  afterEach(async () => {
    unsubscribeMutation?.();
    await resetServicesForTesting(null);
    handle.close();
  });

  it('bootstraps stores, toggles learned/favorite consistently, and notifies mutations', async () => {
    const today = '2026-12-19';
    await bootstrapApp(today);

    expect(useSettingsStore.getState().isLoaded).toBe(true);
    expect(useVocabularyStore.getState().words).toHaveLength(500);
    expect(useDailySetStore.getState().dailySet?.words).toHaveLength(5);

    const firstWordId = useDailySetStore.getState().dailySet!.words[0].id;

    const learned = await toggleWordLearned(firstWordId, today);
    expect(learned?.isLearned).toBe(true);
    expect(mutationCount).toBe(1);
    expect(useDailySetStore.getState().dailySet?.learnedCount).toBe(1);
    expect(
      useVocabularyStore.getState().words.find((word) => word.id === firstWordId)?.isLearned,
    ).toBe(true);
    expect(useDailySetStore.getState().progress?.learnedWords).toBe(1);
    expect(useDailySetStore.getState().progress?.currentStreakDays).toBe(
      learned?.learnedAt && toLocalDateKeyFromIso(learned.learnedAt) === today ? 1 : 0,
    );

    const favored = await toggleWordFavorite(firstWordId, today);
    expect(favored?.isFavorite).toBe(true);
    expect(mutationCount).toBe(2);
    expect(useDailySetStore.getState().progress?.favoriteWords).toBe(1);

    await recordWordViewed(firstWordId);
    expect(
      useVocabularyStore.getState().words.find((word) => word.id === firstWordId)?.reviewCount,
    ).toBe(1);
    expect(
      useDailySetStore.getState().dailySet?.words.find((word) => word.id === firstWordId)
        ?.reviewCount,
    ).toBe(1);
    expect(mutationCount).toBe(2);

    const filteredFavorites = filterWords(useVocabularyStore.getState().words, {
      query: '',
      topic: 'all',
      status: 'favorites',
    });
    expect(filteredFavorites.map((word) => word.id)).toEqual([firstWordId]);

    await useSettingsStore.getState().updateSettings({ widgetRotationHours: 2 });
    expect(useSettingsStore.getState().settings.widgetRotationHours).toBe(2);
    expect(mutationCount).toBe(3);

    await useDailySetStore.getState().swapWord(firstWordId, today);
    expect(mutationCount).toBe(4);
    expect(
      useDailySetStore.getState().dailySet?.words.some((word) => word.id === firstWordId),
    ).toBe(false);
  });
});
