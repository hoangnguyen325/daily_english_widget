import { getServices, notifyDataMutated } from '@/services/container';
import { attachWidgetSyncListener, syncWidgetSnapshot } from '@/shared/widgetSyncService';
import { useDailySetStore } from '@/store/useDailySetStore';
import { useSettingsStore } from '@/store/useSettingsStore';
import { useVocabularyStore } from '@/store/useVocabularyStore';
import type { WordProgress, WordWithProgress } from '@/types/learning';
import { formatLocalDate } from '@/utils/date';

async function findWordCurrentState(wordId: string): Promise<WordWithProgress | null> {
  const fromVocab = useVocabularyStore.getState().words.find((word) => word.id === wordId);
  if (fromVocab) {
    return fromVocab;
  }

  const fromDaily = useDailySetStore.getState().dailySet?.words.find((word) => word.id === wordId);
  if (fromDaily) {
    return fromDaily;
  }

  const { wordRepo } = await getServices();
  return wordRepo.getWordById(wordId);
}

function patchAllStores(wordId: string, progress: WordProgress): void {
  useVocabularyStore.getState().applyProgressPatch(wordId, progress);
  useDailySetStore.getState().applyWordPatch(wordId, progress);
}

/** Initializes SQLite, hydrates Zustand stores, attaches widget sync, and pushes initial snapshot. */
export async function bootstrapApp(date: string = formatLocalDate()): Promise<void> {
  await getServices();
  attachWidgetSyncListener();
  await Promise.all([
    useSettingsStore.getState().loadSettings(),
    useVocabularyStore.getState().loadWords(),
    useDailySetStore.getState().loadToday(date),
  ]);
  try {
    await syncWidgetSnapshot({ date });
  } catch (error: unknown) {
    console.warn('[bootstrapApp] Initial widget sync skipped:', error);
  }
}

export async function toggleWordLearned(
  wordId: string,
  date: string = formatLocalDate(),
): Promise<WordProgress | null> {
  const current = await findWordCurrentState(wordId);
  if (!current) {
    return null;
  }

  const { progressRepo } = await getServices();
  const updated = await progressRepo.setLearned(wordId, !current.isLearned);
  patchAllStores(wordId, updated);
  await useDailySetStore.getState().refreshProgress(date);
  await notifyDataMutated();
  return updated;
}

export async function toggleWordFavorite(
  wordId: string,
  date: string = formatLocalDate(),
): Promise<WordProgress | null> {
  const current = await findWordCurrentState(wordId);
  if (!current) {
    return null;
  }

  const { progressRepo } = await getServices();
  const updated = await progressRepo.setFavorite(wordId, !current.isFavorite);
  patchAllStores(wordId, updated);
  await useDailySetStore.getState().refreshProgress(date);
  await notifyDataMutated();
  return updated;
}

export async function recordWordViewed(wordId: string): Promise<void> {
  const { wordRepo, progressRepo } = await getServices();
  const existing = await wordRepo.getWordById(wordId);
  if (!existing) {
    return;
  }

  const updated = await progressRepo.recordView(wordId);
  patchAllStores(wordId, updated);
}
