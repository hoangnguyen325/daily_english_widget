import type { DailySetRepository } from '@/data/repositories/dailySetRepository';
import type { WordRepository } from '@/data/repositories/wordRepository';
import { DAILY_SET_SIZE, type DailySet, type WordWithProgress } from '@/types/learning';
import { TOPICS, type Topic } from '@/types/vocabulary';
import { addDaysToDateKey, formatLocalDate } from '@/utils/date';

/** Stable non-negative hash used to rotate starting topics deterministically. */
function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/**
 * Picks up to `count` words balanced across topics via deterministic round-robin.
 * Topic starting offset rotates according to `seedKey`.
 */
export function selectBalancedWords(
  candidates: readonly WordWithProgress[],
  count: number,
  seedKey: string,
): WordWithProgress[] {
  if (count <= 0 || candidates.length === 0) {
    return [];
  }

  const buckets = new Map<Topic, WordWithProgress[]>();
  for (const topic of TOPICS) {
    buckets.set(topic, []);
  }
  for (const candidate of candidates) {
    buckets.get(candidate.topic)?.push(candidate);
  }

  const startOffset = hashString(seedKey) % TOPICS.length;
  const orderedTopics = TOPICS.map((_, index) => TOPICS[(startOffset + index) % TOPICS.length]);
  const cursors = new Map<Topic, number>(TOPICS.map((topic) => [topic, 0]));

  const selected: WordWithProgress[] = [];
  while (selected.length < count) {
    let pickedThisPass = false;

    for (const topic of orderedTopics) {
      if (selected.length >= count) {
        break;
      }
      const bucket = buckets.get(topic);
      const cursor = cursors.get(topic) ?? 0;
      if (bucket && cursor < bucket.length) {
        selected.push(bucket[cursor]);
        cursors.set(topic, cursor + 1);
        pickedThisPass = true;
      }
    }

    if (!pickedThisPass) {
      break;
    }
  }

  return selected;
}

function buildDailySet(
  date: string,
  words: WordWithProgress[],
  isAllMastered: boolean,
): DailySet {
  const learnedCount = words.filter((word) => word.isLearned).length;
  return {
    date,
    words,
    learnedCount,
    totalCount: words.length,
    isAllMastered,
  };
}

function pickFromPriorityPools(
  pools: readonly (readonly WordWithProgress[])[],
  count: number,
  seedKey: string,
): WordWithProgress[] {
  const chosen: WordWithProgress[] = [];
  const chosenIds = new Set<string>();

  for (let i = 0; i < pools.length && chosen.length < count; i += 1) {
    const remainingPool = pools[i].filter((word) => !chosenIds.has(word.id));
    const picks = selectBalancedWords(remainingPool, count - chosen.length, `${seedKey}:${i}`);
    for (const word of picks) {
      chosen.push(word);
      chosenIds.add(word.id);
    }
  }

  return chosen;
}

export class DailySetService {
  constructor(
    private readonly wordRepo: WordRepository,
    private readonly dailySetRepo: DailySetRepository,
  ) {}

  async getOrCreateDailySet(date: string = formatLocalDate()): Promise<DailySet> {
    const existing = await this.dailySetRepo.getByDate(date);
    if (existing.length > 0) {
      const remainingUnlearned = await this.wordRepo.getUnlearnedWords();
      return buildDailySet(date, existing, remainingUnlearned.length === 0);
    }

    const unlearned = await this.wordRepo.getUnlearnedWords();
    if (unlearned.length === 0) {
      return buildDailySet(date, [], true);
    }

    const assignedSet = new Set(await this.dailySetRepo.getAllAssignedWordIds());
    const freshUnlearned = unlearned.filter((word) => !assignedSet.has(word.id));
    const carryoverUnlearned = unlearned.filter((word) => assignedSet.has(word.id));

    const selected = pickFromPriorityPools(
      [freshUnlearned, carryoverUnlearned],
      DAILY_SET_SIZE,
      date,
    );

    await this.dailySetRepo.saveSet(
      date,
      selected.map((word) => word.id),
    );

    const saved = await this.dailySetRepo.getByDate(date);
    return buildDailySet(date, saved, false);
  }

  /**
   * Read-only simulation of upcoming daily sets for widget timeline buffering.
   * Does not write anything to `daily_sets`.
   */
  async previewUpcomingSets(
    startDate: string,
    days: number,
  ): Promise<{ date: string; words: WordWithProgress[] }[]> {
    if (days <= 0) {
      return [];
    }

    const [unlearned, assignedIds, todayWords] = await Promise.all([
      this.wordRepo.getUnlearnedWords(),
      this.dailySetRepo.getAllAssignedWordIds(),
      this.dailySetRepo.getByDate(startDate),
    ]);

    const assignedSet = new Set(assignedIds);
    const usedInPreview = new Set<string>(todayWords.map((word) => word.id));
    const results: { date: string; words: WordWithProgress[] }[] = [];

    for (let offset = 1; offset <= days; offset += 1) {
      const targetDate = addDaysToDateKey(startDate, offset);
      const availableFresh = unlearned.filter(
        (word) => !assignedSet.has(word.id) && !usedInPreview.has(word.id),
      );
      const availableCarryover = unlearned.filter(
        (word) => assignedSet.has(word.id) && !usedInPreview.has(word.id),
      );

      const selected = pickFromPriorityPools(
        [availableFresh, availableCarryover],
        DAILY_SET_SIZE,
        targetDate,
      );

      for (const word of selected) {
        usedInPreview.add(word.id);
      }

      results.push({ date: targetDate, words: selected });
    }

    return results;
  }

  async swapWordInDailySet(date: string, wordIdToReplace: string): Promise<DailySet> {
    const existing = await this.dailySetRepo.getByDate(date);
    if (!existing.some((word) => word.id === wordIdToReplace)) {
      const remainingUnlearned = await this.wordRepo.getUnlearnedWords();
      return buildDailySet(date, existing, remainingUnlearned.length === 0);
    }

    const currentIds = existing.map((word) => word.id);
    const [candidates, assignedIds] = await Promise.all([
      this.wordRepo.getUnlearnedWords(currentIds),
      this.dailySetRepo.getAllAssignedWordIds(),
    ]);

    if (candidates.length === 0) {
      const remainingUnlearned = await this.wordRepo.getUnlearnedWords();
      return buildDailySet(date, existing, remainingUnlearned.length === 0);
    }

    const assignedSet = new Set(assignedIds);
    const freshCandidates = candidates.filter((word) => !assignedSet.has(word.id));
    const carryoverCandidates = candidates.filter((word) => assignedSet.has(word.id));

    const [replacement] = pickFromPriorityPools(
      [freshCandidates, carryoverCandidates],
      1,
      `${date}:swap:${wordIdToReplace}`,
    );

    if (replacement) {
      await this.dailySetRepo.replaceWordInSet(date, wordIdToReplace, replacement.id);
    }

    const updated = await this.dailySetRepo.getByDate(date);
    const remainingUnlearned = await this.wordRepo.getUnlearnedWords();
    return buildDailySet(date, updated, remainingUnlearned.length === 0);
  }

  async regenerateDailySet(date: string): Promise<DailySet> {
    const existing = await this.dailySetRepo.getByDate(date);
    const learnedInSet = existing.filter((word) => word.isLearned);
    const previousUnlearnedIds = existing
      .filter((word) => !word.isLearned)
      .map((word) => word.id);
    const previousUnlearnedSet = new Set(previousUnlearnedIds);

    const slotsNeeded = Math.max(0, DAILY_SET_SIZE - learnedInSet.length);
    const [unlearned, assignedIds] = await Promise.all([
      this.wordRepo.getUnlearnedWords(),
      this.dailySetRepo.getAllAssignedWordIds(),
    ]);

    const assignedSet = new Set(assignedIds);
    const freshNotPrevious = unlearned.filter(
      (word) => !assignedSet.has(word.id) && !previousUnlearnedSet.has(word.id),
    );
    const carryoverNotPrevious = unlearned.filter(
      (word) => assignedSet.has(word.id) && !previousUnlearnedSet.has(word.id),
    );
    const fallbackPrevious = unlearned.filter((word) => previousUnlearnedSet.has(word.id));

    const newWords = pickFromPriorityPools(
      [freshNotPrevious, carryoverNotPrevious, fallbackPrevious],
      slotsNeeded,
      `${date}:regen:${previousUnlearnedIds.join(',')}`,
    );

    const nextIds = [...learnedInSet.map((word) => word.id), ...newWords.map((word) => word.id)];
    await this.dailySetRepo.saveSet(date, nextIds);

    const saved = await this.dailySetRepo.getByDate(date);
    return buildDailySet(date, saved, unlearned.length === 0);
  }
}
