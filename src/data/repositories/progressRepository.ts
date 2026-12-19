import type { DatabaseAdapter } from '@/data/db';
import {
  WORD_WITH_PROGRESS_COLUMNS,
  type WordWithProgressRow,
  mapWordRow,
} from '@/data/repositories/wordRepository';
import type { WordProgress, WordWithProgress } from '@/types/learning';
import { TOPICS, type Topic } from '@/types/vocabulary';
import { nowIsoString } from '@/utils/date';

interface ProgressRow {
  word_id: string;
  is_learned: number;
  learned_at: string | null;
  is_favorite: number;
  favorited_at: string | null;
  review_count: number;
  last_viewed_at: string | null;
}

interface TopicAggregateRow {
  topic: string;
  total_count: number;
  learned_count: number;
  favorite_count: number;
}

export interface TopicCounts {
  topic: Topic;
  totalCount: number;
  learnedCount: number;
  favoriteCount: number;
}

function mapProgressRow(row: ProgressRow): WordProgress {
  return {
    wordId: row.word_id,
    isLearned: Number(row.is_learned) === 1,
    learnedAt: row.learned_at ?? null,
    isFavorite: Number(row.is_favorite) === 1,
    favoritedAt: row.favorited_at ?? null,
    reviewCount: Number(row.review_count),
    lastViewedAt: row.last_viewed_at ?? null,
  };
}

export class ProgressRepository {
  constructor(private readonly db: DatabaseAdapter) {}

  async getByWordId(wordId: string): Promise<WordProgress | null> {
    const row = await this.db.getFirstAsync<ProgressRow>(
      `SELECT word_id, is_learned, learned_at, is_favorite, favorited_at, review_count, last_viewed_at
       FROM user_progress
       WHERE word_id = ?`,
      [wordId],
    );
    return row ? mapProgressRow(row) : null;
  }

  async setLearned(
    wordId: string,
    isLearned: boolean,
    timestamp: string = nowIsoString(),
  ): Promise<WordProgress> {
    const learnedFlag = isLearned ? 1 : 0;
    const learnedAt = isLearned ? timestamp : null;

    await this.db.runAsync(
      `INSERT INTO user_progress (word_id, is_learned, learned_at)
       VALUES (?, ?, ?)
       ON CONFLICT(word_id) DO UPDATE SET
         is_learned = excluded.is_learned,
         learned_at = excluded.learned_at`,
      [wordId, learnedFlag, learnedAt],
    );

    const updated = await this.getByWordId(wordId);
    if (!updated) {
      throw new Error(`Failed to read progress after setLearned for "${wordId}"`);
    }
    return updated;
  }

  async setFavorite(
    wordId: string,
    isFavorite: boolean,
    timestamp: string = nowIsoString(),
  ): Promise<WordProgress> {
    const favoriteFlag = isFavorite ? 1 : 0;
    const favoritedAt = isFavorite ? timestamp : null;

    await this.db.runAsync(
      `INSERT INTO user_progress (word_id, is_favorite, favorited_at)
       VALUES (?, ?, ?)
       ON CONFLICT(word_id) DO UPDATE SET
         is_favorite = excluded.is_favorite,
         favorited_at = excluded.favorited_at`,
      [wordId, favoriteFlag, favoritedAt],
    );

    const updated = await this.getByWordId(wordId);
    if (!updated) {
      throw new Error(`Failed to read progress after setFavorite for "${wordId}"`);
    }
    return updated;
  }

  async recordView(
    wordId: string,
    timestamp: string = nowIsoString(),
  ): Promise<WordProgress> {
    await this.db.runAsync(
      `INSERT INTO user_progress (word_id, review_count, last_viewed_at)
       VALUES (?, 1, ?)
       ON CONFLICT(word_id) DO UPDATE SET
         review_count = user_progress.review_count + 1,
         last_viewed_at = excluded.last_viewed_at`,
      [wordId, timestamp],
    );

    const updated = await this.getByWordId(wordId);
    if (!updated) {
      throw new Error(`Failed to read progress after recordView for "${wordId}"`);
    }
    return updated;
  }

  async getTopicCounts(): Promise<TopicCounts[]> {
    const rows = await this.db.getAllAsync<TopicAggregateRow>(
      `SELECT
         w.topic AS topic,
         COUNT(*) AS total_count,
         SUM(CASE WHEN COALESCE(p.is_learned, 0) = 1 THEN 1 ELSE 0 END) AS learned_count,
         SUM(CASE WHEN COALESCE(p.is_favorite, 0) = 1 THEN 1 ELSE 0 END) AS favorite_count
       FROM words w
       LEFT JOIN user_progress p ON p.word_id = w.id
       GROUP BY w.topic`,
    );

    const byTopic = new Map<string, TopicAggregateRow>();
    for (const row of rows) {
      byTopic.set(row.topic, row);
    }

    return TOPICS.map((topic) => {
      const row = byTopic.get(topic);
      return {
        topic,
        totalCount: row ? Number(row.total_count) : 0,
        learnedCount: row ? Number(row.learned_count ?? 0) : 0,
        favoriteCount: row ? Number(row.favorite_count ?? 0) : 0,
      };
    });
  }

  async getLearnedTimestamps(): Promise<string[]> {
    const rows = await this.db.getAllAsync<{ learned_at: string }>(
      `SELECT learned_at
       FROM user_progress
       WHERE is_learned = 1 AND learned_at IS NOT NULL`,
    );
    return rows.map((row) => row.learned_at);
  }

  async getFavorites(): Promise<WordWithProgress[]> {
    const rows = await this.db.getAllAsync<WordWithProgressRow>(
      `SELECT ${WORD_WITH_PROGRESS_COLUMNS}
       FROM words w
       INNER JOIN user_progress p ON p.word_id = w.id
       WHERE p.is_favorite = 1
       ORDER BY p.favorited_at DESC, w.sort_order ASC`,
    );
    return rows.map(mapWordRow);
  }
}
