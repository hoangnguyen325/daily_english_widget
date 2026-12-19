import type { DatabaseAdapter, SqlBindValue } from '@/data/db';
import type { VocabularyFilter, WordWithProgress } from '@/types/learning';
import type { CefrLevel, PartOfSpeech, Topic } from '@/types/vocabulary';

export interface WordWithProgressRow {
  id: string;
  word: string;
  phonetic: string;
  part_of_speech: string;
  meaning_vi: string;
  example_en: string;
  example_vi: string;
  topic: string;
  level: string;
  is_learned: number | null;
  learned_at: string | null;
  is_favorite: number | null;
  favorited_at: string | null;
  review_count: number | null;
  last_viewed_at: string | null;
}

export const WORD_WITH_PROGRESS_COLUMNS = `
  w.id,
  w.word,
  w.phonetic,
  w.part_of_speech,
  w.meaning_vi,
  w.example_en,
  w.example_vi,
  w.topic,
  w.level,
  p.is_learned,
  p.learned_at,
  p.is_favorite,
  p.favorited_at,
  p.review_count,
  p.last_viewed_at
`;

export function mapWordRow(row: WordWithProgressRow): WordWithProgress {
  return {
    id: row.id,
    word: row.word,
    phonetic: row.phonetic,
    partOfSpeech: row.part_of_speech as PartOfSpeech,
    meaningVi: row.meaning_vi,
    exampleEn: row.example_en,
    exampleVi: row.example_vi,
    topic: row.topic as Topic,
    level: row.level as CefrLevel,
    isLearned: Number(row.is_learned ?? 0) === 1,
    learnedAt: row.learned_at ?? null,
    isFavorite: Number(row.is_favorite ?? 0) === 1,
    favoritedAt: row.favorited_at ?? null,
    reviewCount: Number(row.review_count ?? 0),
    lastViewedAt: row.last_viewed_at ?? null,
  };
}

export class WordRepository {
  constructor(private readonly db: DatabaseAdapter) {}

  async getAllWords(filter?: Partial<VocabularyFilter>): Promise<WordWithProgress[]> {
    const clauses: string[] = [];
    const params: SqlBindValue[] = [];

    if (filter?.topic && filter.topic !== 'all') {
      clauses.push('w.topic = ?');
      params.push(filter.topic);
    }

    switch (filter?.status) {
      case 'unlearned':
        clauses.push('COALESCE(p.is_learned, 0) = 0');
        break;
      case 'learned':
        clauses.push('COALESCE(p.is_learned, 0) = 1');
        break;
      case 'favorites':
        clauses.push('COALESCE(p.is_favorite, 0) = 1');
        break;
      default:
        break;
    }

    const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const rows = await this.db.getAllAsync<WordWithProgressRow>(
      `SELECT ${WORD_WITH_PROGRESS_COLUMNS}
       FROM words w
       LEFT JOIN user_progress p ON p.word_id = w.id
       ${where}
       ORDER BY w.sort_order ASC`,
      params,
    );

    const mapped = rows.map(mapWordRow);
    const trimmedQuery = filter?.query?.trim().toLowerCase() ?? '';
    if (!trimmedQuery) {
      return mapped;
    }

    // Filter in JS so Vietnamese diacritics match accurately with Unicode lowercasing.
    return mapped.filter(
      (item) =>
        item.word.toLowerCase().includes(trimmedQuery) ||
        item.meaningVi.toLowerCase().includes(trimmedQuery),
    );
  }

  async getWordById(id: string): Promise<WordWithProgress | null> {
    const row = await this.db.getFirstAsync<WordWithProgressRow>(
      `SELECT ${WORD_WITH_PROGRESS_COLUMNS}
       FROM words w
       LEFT JOIN user_progress p ON p.word_id = w.id
       WHERE w.id = ?`,
      [id],
    );
    return row ? mapWordRow(row) : null;
  }

  async getWordsByIds(ids: string[]): Promise<WordWithProgress[]> {
    if (ids.length === 0) {
      return [];
    }
    const placeholders = ids.map(() => '?').join(', ');
    const rows = await this.db.getAllAsync<WordWithProgressRow>(
      `SELECT ${WORD_WITH_PROGRESS_COLUMNS}
       FROM words w
       LEFT JOIN user_progress p ON p.word_id = w.id
       WHERE w.id IN (${placeholders})
       ORDER BY w.sort_order ASC`,
      ids,
    );
    return rows.map(mapWordRow);
  }

  async getUnlearnedWords(excludeWordIds: string[] = []): Promise<WordWithProgress[]> {
    const clauses = ['COALESCE(p.is_learned, 0) = 0'];
    const params: SqlBindValue[] = [];

    if (excludeWordIds.length > 0) {
      const placeholders = excludeWordIds.map(() => '?').join(', ');
      clauses.push(`w.id NOT IN (${placeholders})`);
      params.push(...excludeWordIds);
    }

    const rows = await this.db.getAllAsync<WordWithProgressRow>(
      `SELECT ${WORD_WITH_PROGRESS_COLUMNS}
       FROM words w
       LEFT JOIN user_progress p ON p.word_id = w.id
       WHERE ${clauses.join(' AND ')}
       ORDER BY w.sort_order ASC`,
      params,
    );
    return rows.map(mapWordRow);
  }

  async getCount(): Promise<number> {
    const row = await this.db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) AS count FROM words',
    );
    return row ? Number(row.count) : 0;
  }
}
