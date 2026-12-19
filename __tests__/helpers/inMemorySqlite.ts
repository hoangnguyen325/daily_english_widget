import { DatabaseSync } from 'node:sqlite';

import type { DatabaseAdapter, SqlBindValue } from '@/data/db';

export interface InMemorySqliteHandle {
  adapter: DatabaseAdapter;
  close: () => void;
}

/**
 * Wraps Node's built-in SQLite 3 (`node:sqlite`) behind `DatabaseAdapter` so Jest
 * tests exercise real SQL queries, constraints, joins, and transactions.
 */
export function createInMemoryDatabase(): InMemorySqliteHandle {
  const db = new DatabaseSync(':memory:');
  let txDepth = 0;

  const adapter: DatabaseAdapter = {
    async execAsync(source: string): Promise<void> {
      db.exec(source);
    },

    async runAsync(source: string, params: SqlBindValue[] = []) {
      const statement = db.prepare(source);
      const result = statement.run(...params);
      return {
        changes: Number(result.changes),
        lastInsertRowId: Number(result.lastInsertRowid),
      };
    },

    async getFirstAsync<T>(source: string, params: SqlBindValue[] = []): Promise<T | null> {
      const statement = db.prepare(source);
      const row = statement.get(...params);
      return row === undefined ? null : (row as T);
    },

    async getAllAsync<T>(source: string, params: SqlBindValue[] = []): Promise<T[]> {
      const statement = db.prepare(source);
      return statement.all(...params) as T[];
    },

    async withTransactionAsync(task: () => Promise<void>): Promise<void> {
      const isNested = txDepth > 0;
      const savepointName = `sp_${txDepth}`;
      txDepth += 1;

      db.exec(isNested ? `SAVEPOINT ${savepointName}` : 'BEGIN');
      try {
        await task();
        db.exec(isNested ? `RELEASE SAVEPOINT ${savepointName}` : 'COMMIT');
      } catch (error: unknown) {
        db.exec(isNested ? `ROLLBACK TO SAVEPOINT ${savepointName}` : 'ROLLBACK');
        if (isNested) {
          db.exec(`RELEASE SAVEPOINT ${savepointName}`);
        }
        throw error;
      } finally {
        txDepth -= 1;
      }
    },
  };

  return {
    adapter,
    close: () => db.close(),
  };
}
