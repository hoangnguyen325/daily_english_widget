import type { DailySetRepository } from '@/data/repositories/dailySetRepository';
import type { ProgressRepository } from '@/data/repositories/progressRepository';
import type {
  DailySetSummary,
  OverallProgress,
  TopicProgress,
  WordWithProgress,
} from '@/types/learning';
import { addDaysToDateKey, formatLocalDate, toLocalDateKeyFromIso } from '@/utils/date';

/**
 * Counts consecutive local days with at least one learned word.
 * Accepts either today or yesterday as the active anchor so a streak does not
 * reset before the user studies today.
 */
export function calculateStreakDays(
  localDateKeys: Iterable<string>,
  todayDate: string,
): number {
  const uniqueDates = new Set(localDateKeys);
  const yesterday = addDaysToDateKey(todayDate, -1);

  let cursor: string;
  if (uniqueDates.has(todayDate)) {
    cursor = todayDate;
  } else if (uniqueDates.has(yesterday)) {
    cursor = yesterday;
  } else {
    return 0;
  }

  let streak = 0;
  while (uniqueDates.has(cursor)) {
    streak += 1;
    cursor = addDaysToDateKey(cursor, -1);
  }
  return streak;
}

function toPercentage(part: number, total: number): number {
  if (total <= 0) {
    return 0;
  }
  return Math.round((part / total) * 100);
}

export class ProgressService {
  constructor(
    private readonly progressRepo: ProgressRepository,
    private readonly dailySetRepo: DailySetRepository,
  ) {}

  async getOverallProgress(todayDate: string = formatLocalDate()): Promise<OverallProgress> {
    const [topicCounts, learnedTimestamps] = await Promise.all([
      this.progressRepo.getTopicCounts(),
      this.progressRepo.getLearnedTimestamps(),
    ]);

    const byTopic: TopicProgress[] = topicCounts.map((row) => ({
      topic: row.topic,
      learnedCount: row.learnedCount,
      favoriteCount: row.favoriteCount,
      totalCount: row.totalCount,
      percentage: toPercentage(row.learnedCount, row.totalCount),
    }));

    const totalWords = byTopic.reduce((sum, item) => sum + item.totalCount, 0);
    const learnedWords = byTopic.reduce((sum, item) => sum + item.learnedCount, 0);
    const favoriteWords = byTopic.reduce((sum, item) => sum + item.favoriteCount, 0);

    const learnedDateKeys = learnedTimestamps.map((iso) => toLocalDateKeyFromIso(iso));
    const todayLearnedCount = learnedDateKeys.filter((key) => key === todayDate).length;
    const currentStreakDays = calculateStreakDays(learnedDateKeys, todayDate);

    return {
      totalWords,
      learnedWords,
      favoriteWords,
      percentage: toPercentage(learnedWords, totalWords),
      currentStreakDays,
      todayLearnedCount,
      byTopic,
    };
  }

  async getDailyHistory(limit = 30): Promise<DailySetSummary[]> {
    const entries = await this.dailySetRepo.getHistory(limit);
    return entries.map((entry) => ({
      date: entry.date,
      words: entry.words,
      learnedCount: entry.words.filter((word) => word.isLearned).length,
      totalCount: entry.words.length,
    }));
  }

  async getFavorites(): Promise<WordWithProgress[]> {
    return this.progressRepo.getFavorites();
  }
}
