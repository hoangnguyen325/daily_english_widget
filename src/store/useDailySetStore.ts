import { create } from 'zustand';

import { getServices, notifyDataMutated } from '@/services/container';
import type {
  DailySet,
  DailySetSummary,
  OverallProgress,
  WordProgress,
  WordWithProgress,
} from '@/types/learning';
import { formatLocalDate } from '@/utils/date';

function patchWord(word: WordWithProgress, progress: WordProgress): WordWithProgress {
  return {
    ...word,
    isLearned: progress.isLearned,
    learnedAt: progress.learnedAt,
    isFavorite: progress.isFavorite,
    favoritedAt: progress.favoritedAt,
    reviewCount: progress.reviewCount,
    lastViewedAt: progress.lastViewedAt,
  };
}

interface DailySetState {
  dailySet: DailySet | null;
  progress: OverallProgress | null;
  history: DailySetSummary[];
  isLoading: boolean;
  error: string | null;
  loadToday: (date?: string) => Promise<void>;
  refreshProgress: (date?: string) => Promise<void>;
  swapWord: (wordId: string, date?: string) => Promise<void>;
  regenerateToday: (date?: string) => Promise<void>;
  applyWordPatch: (wordId: string, progress: WordProgress) => void;
  reset: () => void;
}

const initialState = {
  dailySet: null as DailySet | null,
  progress: null as OverallProgress | null,
  history: [] as DailySetSummary[],
  isLoading: false,
  error: null as string | null,
};

export const useDailySetStore = create<DailySetState>((set, get) => ({
  ...initialState,

  loadToday: async (date = formatLocalDate()) => {
    set({ isLoading: true, error: null });
    try {
      const { dailySetService, progressService } = await getServices();
      const [dailySet, progress, history] = await Promise.all([
        dailySetService.getOrCreateDailySet(date),
        progressService.getOverallProgress(date),
        progressService.getDailyHistory(),
      ]);
      set({ dailySet, progress, history, isLoading: false });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to load daily set.';
      set({ isLoading: false, error: message });
    }
  },

  refreshProgress: async (date = get().dailySet?.date ?? formatLocalDate()) => {
    try {
      const { progressService } = await getServices();
      const [progress, history] = await Promise.all([
        progressService.getOverallProgress(date),
        progressService.getDailyHistory(),
      ]);
      set({ progress, history });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to refresh progress.';
      set({ error: message });
    }
  },

  swapWord: async (wordId, date = get().dailySet?.date ?? formatLocalDate()) => {
    set({ isLoading: true, error: null });
    try {
      const { dailySetService, progressService } = await getServices();
      const dailySet = await dailySetService.swapWordInDailySet(date, wordId);
      const history = await progressService.getDailyHistory();
      set({ dailySet, history, isLoading: false });
      await notifyDataMutated();
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to swap word.';
      set({ isLoading: false, error: message });
    }
  },

  regenerateToday: async (date = get().dailySet?.date ?? formatLocalDate()) => {
    set({ isLoading: true, error: null });
    try {
      const { dailySetService, progressService } = await getServices();
      const dailySet = await dailySetService.regenerateDailySet(date);
      const history = await progressService.getDailyHistory();
      set({ dailySet, history, isLoading: false });
      await notifyDataMutated();
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to regenerate daily set.';
      set({ isLoading: false, error: message });
    }
  },

  applyWordPatch: (wordId, progress) =>
    set((state) => {
      const nextDailySet = state.dailySet
        ? (() => {
            const words = state.dailySet.words.map((word) =>
              word.id === wordId ? patchWord(word, progress) : word,
            );
            return {
              ...state.dailySet,
              words,
              learnedCount: words.filter((word) => word.isLearned).length,
            };
          })()
        : null;

      const nextHistory = state.history.map((entry) => {
        if (!entry.words.some((word) => word.id === wordId)) {
          return entry;
        }
        const words = entry.words.map((word) =>
          word.id === wordId ? patchWord(word, progress) : word,
        );
        return {
          ...entry,
          words,
          learnedCount: words.filter((word) => word.isLearned).length,
        };
      });

      return { dailySet: nextDailySet, history: nextHistory };
    }),

  reset: () => set({ ...initialState }),
}));
