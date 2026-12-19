declare module 'node:sqlite' {
  export type SQLInputValue = null | number | bigint | string | ArrayBufferView;

  export interface StatementResultingChanges {
    changes: number | bigint;
    lastInsertRowid: number | bigint;
  }

  export interface StatementSync {
    run(...anonymousParameters: SQLInputValue[]): StatementResultingChanges;
    get(...anonymousParameters: SQLInputValue[]): unknown;
    all(...anonymousParameters: SQLInputValue[]): unknown[];
  }

  export class DatabaseSync {
    constructor(path: string);
    exec(source: string): void;
    prepare(source: string): StatementSync;
    close(): void;
  }
}
