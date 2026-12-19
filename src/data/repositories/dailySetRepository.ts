import type { DatabaseAdapter } from '@/data/db';
import {
  WORD_WITH_PROGRESS_COLUMNS,
  type WordWithProgressRow,
  mapWordRow,
} from '@/data/repositories/wordRepository';
import type { WordWithProgress } from '@/types/learning';
import { nowIsoString } from '@/utils/date';

interface HistoryWordRow extends WordWithProgressRow {
  date: string;
  position: number;
}

export class DailySetRepository {
  constructor(private readonly db: DatabaseAdapter) {}

  async getByDate(date: string): Promise<WordWithProgress[]> {
    const rows = await this.db.getAllAsync<WordWithProgressRow>(
      `SELECT ${WORD_WITH_PROGRESS_COLUMNS}
       FROM daily_sets ds
       INNER JOIN words w ON w.id = ds.word_id
       LEFT JOIN user_progress p ON p.word_id = w.id
       WHERE ds.date = ?
       ORDER BY ds.position ASC`,
      [date],
    );
    return rows.map(mapWordRow);
  }

  async saveSet(
    date: string,
    wordIds: string[],
    createdAt: string = nowIsoString(),
  ): Promise<void> {
    await this.db.withTransactionAsync(async () => {
      await this.db.runAsync('DELETE FROM daily_sets WHERE date = ?', [date]);
      for (let position = 0; position < wordIds.length; position += 1) {
        await this.db.runAsync(
          `INSERT INTO daily_sets (date, word_id, position, created_at)
           VALUES (?, ?, ?, ?)`,
          [date, wordIds[position], position, createdAt],
        );
      }
    });
  }

  async replaceWordInSet(
    date: string,
    oldWordId: string,
    newWordId: string,
    createdAt: string = nowIsoString(),
  ): Promise<boolean> {
    let replaced = false;

    await this.db.withTransactionAsync(async () => {
      const existing = await this.db.getFirstAsync<{ position: number }>(
        `SELECT position FROM daily_sets WHERE date = ? AND word_id = ?`,
        [date, oldWordId],
      );
      if (!existing) {
        return;
      }

      const duplicate = await this.db.getFirstAsync<{ word_id: string }>(
        `SELECT word_id FROM daily_sets WHERE date = ? AND word_id = ?`,
        [date, newWordId],
      );
      if (duplicate) {
        return;
      }

      await this.db.runAsync('DELETE FROM daily_sets WHERE date = ? AND word_id = ?', [
        date,
        oldWordId,
      ]);
      await this.db.runAsync(
        `INSERT INTO daily_sets (date, word_id, position, created_at)
         VALUES (?, ?, ?, ?)`,
        [date, newWordId, Number(existing.position), createdAt],
      );
      replaced = true;
    });

    return replaced;
  }

  async getAllAssignedWordIds(): Promise<string[]> {
    const rows = await this.db.getAllAsync<{ word_id: string }>(
      'SELECT DISTINCT word_id FROM daily_sets',
    );
    return rows.map((row) => row.word_id);
  }

  async getHistory(limit = 30): Promise<{ date: string; words: WordWithProgress[] }[]> {
    if (limit <= 0) {
      return [];
    }

    const dateRows = await this.db.getAllAsync<{ date: string }>(
      `SELECT DISTINCT date
       FROM daily_sets
       ORDER BY date DESC
       LIMIT ?`,
      [limit],
    );

    if (dateRows.length === 0) {
      return [];
    }

    const dates = dateRows.map((row) => row.date);
    const placeholders = dates.map(() => '?').join(', ');

    const rows = await this.db.getAllAsync<HistoryWordRow>(
      `SELECT ds.date, ds.position, ${WORD_WITH_PROGRESS_COLUMNS}
       FROM daily_sets ds
       INNER JOIN words w ON w.id = ds.word_id
       LEFT JOIN user_progress p ON p.word_id = w.id
       WHERE ds.date IN (${placeholders})
       ORDER BY ds.date DESC, ds.position ASC`,
      dates,
    );

    const grouped = new Map<string, WordWithProgress[]>();
    for (const date of dates) {
      grouped.set(date, []);
    }
    for (const row of rows) {
      grouped.get(row.date)?.push(mapWordRow(row));
    }

    return dates.map((date) => ({
      date,
      words: grouped.get(date) ?? [],
    }));
  }
}
