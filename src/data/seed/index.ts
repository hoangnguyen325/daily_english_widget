import type { Topic, Word } from '@/types/vocabulary';

import { communicationWords } from './words/communication';
import { dailyLifeWords } from './words/dailyLife';
import { educationWords } from './words/education';
import { environmentWords } from './words/environment';
import { healthWords } from './words/health';
import { technologyWords } from './words/technology';
import { travelWords } from './words/travel';
import { workWords } from './words/work';

/**
 * Bump when seed content changes so the data layer can upsert new/updated words
 * without touching the user's progress (handled in Phase 3).
 */
export const SEED_VERSION = 1;

export const WORDS_BY_TOPIC: Record<Topic, readonly Word[]> = {
  education: educationWords,
  work: workWords,
  travel: travelWords,
  health: healthWords,
  technology: technologyWords,
  environment: environmentWords,
  communication: communicationWords,
  daily_life: dailyLifeWords,
};

/** All 500 B1 words, grouped by topic in a stable order. */
export const SEED_WORDS: readonly Word[] = Object.values(WORDS_BY_TOPIC).flat();
