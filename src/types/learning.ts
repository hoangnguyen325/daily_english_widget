import type { Topic, Word } from '@/types/vocabulary';

export const DAILY_SET_SIZE = 5;

export const ALLOWED_ROTATION_HOURS = [1, 2, 3, 4, 6] as const;
export type WidgetRotationHours = (typeof ALLOWED_ROTATION_HOURS)[number];

export const ALLOWED_SPEECH_ACCENTS = ['en-US', 'en-GB'] as const;
export type SpeechAccent = (typeof ALLOWED_SPEECH_ACCENTS)[number];

export const ALLOWED_SPEECH_RATES = [0.75, 1.0] as const;
export type SpeechRate = (typeof ALLOWED_SPEECH_RATES)[number];

export type WordStatusFilter = 'all' | 'unlearned' | 'learned' | 'favorites';

export interface VocabularyFilter {
  query: string;
  topic: Topic | 'all';
  status: WordStatusFilter;
}

export interface WordProgress {
  wordId: string;
  isLearned: boolean;
  learnedAt: string | null;
  isFavorite: boolean;
  favoritedAt: string | null;
  reviewCount: number;
  lastViewedAt: string | null;
}

export interface WordWithProgress extends Word, Omit<WordProgress, 'wordId'> {}

export interface DailySet {
  date: string;
  words: WordWithProgress[];
  learnedCount: number;
  totalCount: number;
  isAllMastered: boolean;
}

export interface DailySetSummary {
  date: string;
  words: WordWithProgress[];
  learnedCount: number;
  totalCount: number;
}

export interface TopicProgress {
  topic: Topic;
  learnedCount: number;
  favoriteCount: number;
  totalCount: number;
  percentage: number;
}

export interface OverallProgress {
  totalWords: number;
  learnedWords: number;
  favoriteWords: number;
  percentage: number;
  currentStreakDays: number;
  todayLearnedCount: number;
  byTopic: TopicProgress[];
}

export interface AppSettings {
  widgetRotationHours: WidgetRotationHours;
  speechAccent: SpeechAccent;
  speechRate: SpeechRate;
  dailyGoal: number;
}

export const DEFAULT_APP_SETTINGS: AppSettings = {
  widgetRotationHours: 3,
  speechAccent: 'en-US',
  speechRate: 1.0,
  dailyGoal: DAILY_SET_SIZE,
};
