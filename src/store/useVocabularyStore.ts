import { create } from 'zustand';

import { getServices } from '@/services/container';
import type {
  VocabularyFilter,
  WordProgress,
  WordStatusFilter,
  WordWithProgress,
} from '@/types/learning';
import type { Topic } from '@/types/vocabulary';

export const DEFAULT_VOCABULARY_FILTER: VocabularyFilter = {
  query: '',
  topic: 'all',
  status: 'all',
};

/** Pure filter helper usable by both stores and React selectors/memoization. */
export function filterWords(
  words: readonly WordWithProgress[],
  filter: VocabularyFilter,
): WordWithProgress[] {
  const query = filter.query.trim().toLowerCase();

  return words.filter((word) => {
    if (filter.topic !== 'all' && word.topic !== filter.topic) {
      return false;
    }

    if (filter.status === 'unlearned' && word.isLearned) {
      return false;
    }
    if (filter.status === 'learned' && !word.isLearned) {
      return false;
    }
    if (filter.status === 'favorites' && !word.isFavorite) {
      return false;
    }

    if (query) {
      return (
        word.word.toLowerCase().includes(query) ||
        word.meaningVi.toLowerCase().includes(query)
      );
    }

    return true;
  });
}

function patchWordProgress(
  word: WordWithProgress,
  progress: WordProgress,
): WordWithProgress {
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

interface VocabularyState {
  words: WordWithProgress[];
  filter: VocabularyFilter;
  isLoading: boolean;
  error: string | null;
  loadWords: () => Promise<void>;
  setQuery: (query: string) => void;
  setTopic: (topic: Topic | 'all') => void;
  setStatus: (status: WordStatusFilter) => void;
  resetFilter: () => void;
  applyProgressPatch: (wordId: string, progress: WordProgress) => void;
  reset: () => void;
}

const initialState = {
  words: [] as WordWithProgress[],
  filter: { ...DEFAULT_VOCABULARY_FILTER },
  isLoading: false,
  error: null as string | null,
};

export const useVocabularyStore = create<VocabularyState>((set) => ({
  ...initialState,

  loadWords: async () => {
    set({ isLoading: true, error: null });
    try {
      const { wordRepo } = await getServices();
      const words = await wordRepo.getAllWords();
      set({ words, isLoading: false });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to load vocabulary.';
      set({ isLoading: false, error: message });
    }
  },

  setQuery: (query) =>
    set((state) => ({ filter: { ...state.filter, query } })),

  setTopic: (topic) =>
    set((state) => ({ filter: { ...state.filter, topic } })),

  setStatus: (status) =>
    set((state) => ({ filter: { ...state.filter, status } })),

  resetFilter: () => set({ filter: { ...DEFAULT_VOCABULARY_FILTER } }),

  applyProgressPatch: (wordId, progress) =>
    set((state) => ({
      words: state.words.map((word) =>
        word.id === wordId ? patchWordProgress(word, progress) : word,
      ),
    })),

  reset: () => set({ ...initialState, filter: { ...DEFAULT_VOCABULARY_FILTER } }),
}));
