import type { Topic, Word, WordEntry } from '@/types/vocabulary';

/** Builds the stable word id, e.g. "check in" -> "check-in". */
export function toWordId(word: string): string {
  return word.trim().toLowerCase().replace(/\s+/g, '-');
}

/** Attaches topic, level and id to every entry of a topic file. */
export function defineTopic(topic: Topic, entries: readonly WordEntry[]): Word[] {
  return entries.map((entry) => ({
    ...entry,
    id: toWordId(entry.word),
    topic,
    level: 'B1',
  }));
}
