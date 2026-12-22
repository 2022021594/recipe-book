import type { Database } from '@/storage/database';

// expo-sqlite는 기기에서만 동작하므로, 같은 SQL을 Node의 SQLite로 실행한다.
const { DatabaseSync } = require('node:sqlite');

export function memoryDatabase(): Database {
  const db = new DatabaseSync(':memory:');
  return {
    execAsync: async (sql) => void db.exec(sql),
    runAsync: async (sql, params) => db.prepare(sql).run(...params),
    getAllAsync: async (sql) => db.prepare(sql).all().map((row: object) => ({ ...row })),
    withTransactionAsync: async (task) => {
      db.exec('BEGIN');
      try {
        await task();
        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
  };
}
