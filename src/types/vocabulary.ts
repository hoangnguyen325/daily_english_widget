/**
 * Core vocabulary domain types shared by the data layer, business logic and UI.
 */

export const TOPICS = [
  'education',
  'work',
  'travel',
  'health',
  'technology',
  'environment',
  'communication',
  'daily_life',
] as const;

export type Topic = (typeof TOPICS)[number];

export const TOPIC_LABELS: Record<Topic, { en: string; vi: string }> = {
  education: { en: 'Education', vi: 'Giáo dục' },
  work: { en: 'Work', vi: 'Công việc' },
  travel: { en: 'Travel', vi: 'Du lịch' },
  health: { en: 'Health', vi: 'Sức khỏe' },
  technology: { en: 'Technology', vi: 'Công nghệ' },
  environment: { en: 'Environment', vi: 'Môi trường' },
  communication: { en: 'Communication', vi: 'Giao tiếp' },
  daily_life: { en: 'Daily Life', vi: 'Đời sống hằng ngày' },
};

export const PARTS_OF_SPEECH = [
  'noun',
  'verb',
  'adjective',
  'adverb',
  'preposition',
  'conjunction',
  'pronoun',
  'determiner',
  'exclamation',
] as const;

export type PartOfSpeech = (typeof PARTS_OF_SPEECH)[number];

export type CefrLevel = 'B1';

/** A vocabulary entry as written by content authors (topic files). */
export interface WordEntry {
  word: string;
  /** IPA, American English, wrapped in slashes, e.g. "/ˈæk.sənt/". */
  phonetic: string;
  partOfSpeech: PartOfSpeech;
  /** Short Vietnamese definition. */
  meaningVi: string;
  /** English example sentence that contains the word (or an inflected form). */
  exampleEn: string;
  /** Vietnamese translation of the example sentence. */
  exampleVi: string;
}

/** A complete vocabulary record, as stored in SQLite and shared with the widget. */
export interface Word extends WordEntry {
  /** Stable identifier derived from the word; never changes once released. */
  id: string;
  topic: Topic;
  level: CefrLevel;
}
