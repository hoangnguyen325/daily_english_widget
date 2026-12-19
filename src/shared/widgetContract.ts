import type { WordWithProgress } from '@/types/learning';
import { TOPIC_LABELS, type PartOfSpeech, type Topic } from '@/types/vocabulary';

/**
 * Versioned App Groups snapshot contract shared with Swift `Codable` models
 * in `targets/widget/SharedModels.swift`. Keep field names strictly in sync.
 */
export const WIDGET_SCHEMA_VERSION = 1;
export const WIDGET_STORAGE_KEY = 'daily_english_widget_snapshot_v1';
export const WIDGET_UPCOMING_BUFFER_DAYS = 3;
export const WIDGET_MAX_PAYLOAD_BYTES = 64 * 1024;

export interface WidgetWordItem {
  id: string;
  word: string;
  phonetic: string;
  partOfSpeech: PartOfSpeech;
  meaningVi: string;
  exampleEn: string;
  topic: Topic;
  topicLabelEn: string;
  isLearned: boolean;
  isFavorite: boolean;
}

export interface WidgetDaySet {
  date: string;
  words: WidgetWordItem[];
}

export interface WidgetStats {
  learnedCount: number;
  totalCount: number;
  todayLearnedCount: number;
  todayTotalCount: number;
  streakDays: number;
}

export interface WidgetSnapshotPayload {
  schemaVersion: number;
  generatedAt: string;
  activeDate: string;
  rotationIntervalHours: number;
  dailySet: WidgetWordItem[];
  upcomingSets: WidgetDaySet[];
  stats: WidgetStats;
}

export function toWidgetWordItem(word: WordWithProgress): WidgetWordItem {
  return {
    id: word.id,
    word: word.word,
    phonetic: word.phonetic,
    partOfSpeech: word.partOfSpeech,
    meaningVi: word.meaningVi,
    exampleEn: word.exampleEn,
    topic: word.topic,
    topicLabelEn: TOPIC_LABELS[word.topic].en,
    isLearned: word.isLearned,
    isFavorite: word.isFavorite,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isWidgetWordItem(value: unknown): value is WidgetWordItem {
  if (!isRecord(value)) {
    return false;
  }
  return (
    typeof value.id === 'string' &&
    typeof value.word === 'string' &&
    typeof value.phonetic === 'string' &&
    typeof value.partOfSpeech === 'string' &&
    typeof value.meaningVi === 'string' &&
    typeof value.exampleEn === 'string' &&
    typeof value.topic === 'string' &&
    typeof value.topicLabelEn === 'string' &&
    typeof value.isLearned === 'boolean' &&
    typeof value.isFavorite === 'boolean'
  );
}

function isWidgetDaySet(value: unknown): value is WidgetDaySet {
  if (!isRecord(value)) {
    return false;
  }
  return (
    typeof value.date === 'string' &&
    Array.isArray(value.words) &&
    value.words.every(isWidgetWordItem)
  );
}

function isWidgetStats(value: unknown): value is WidgetStats {
  if (!isRecord(value)) {
    return false;
  }
  return (
    typeof value.learnedCount === 'number' &&
    typeof value.totalCount === 'number' &&
    typeof value.todayLearnedCount === 'number' &&
    typeof value.todayTotalCount === 'number' &&
    typeof value.streakDays === 'number'
  );
}

export function isValidWidgetSnapshot(value: unknown): value is WidgetSnapshotPayload {
  if (!isRecord(value)) {
    return false;
  }
  return (
    value.schemaVersion === WIDGET_SCHEMA_VERSION &&
    typeof value.generatedAt === 'string' &&
    typeof value.activeDate === 'string' &&
    typeof value.rotationIntervalHours === 'number' &&
    Array.isArray(value.dailySet) &&
    value.dailySet.every(isWidgetWordItem) &&
    Array.isArray(value.upcomingSets) &&
    value.upcomingSets.every(isWidgetDaySet) &&
    isWidgetStats(value.stats)
  );
}
