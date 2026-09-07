/* eslint-disable @typescript-eslint/no-explicit-any */
declare module 'node:sqlite' {
  export class DatabaseSync {
    constructor(location: string, options?: { readOnly?: boolean; open?: boolean } );
    exec(sql: string): void;
    prepare(sql: string): {
      run(...params: any[]): { lastInsertRowid: number | bigint; changes: number };
      get(...params: any[]): any;
      all(...params: any[]): any[];
    };
    close(): void;
  }
}