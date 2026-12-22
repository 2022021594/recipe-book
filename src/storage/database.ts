import type { Progress } from '@/domain/progress';

/** expo-sqlite의 SQLiteDatabase 중 여기서 쓰는 부분 */
export type Database = {
  execAsync(sql: string): Promise<void>;
  runAsync(sql: string, params: (string | number | null)[]): Promise<unknown>;
  getAllAsync<T>(sql: string): Promise<T[]>;
  withTransactionAsync(task: () => Promise<void>): Promise<void>;
};

export type SettingKey = 'country' | 'language';

const SCHEMA_VERSION = 1;

export async function migrate(db: Database) {
  const [row] = await db.getAllAsync<{ user_version: number }>('PRAGMA user_version');
  if ((row?.user_version ?? 0) >= SCHEMA_VERSION) return;
  await db.withTransactionAsync(async () => {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS progress (
        profile TEXT NOT NULL,
        dish_id TEXT NOT NULL,
        seen_at TEXT,
        cooked_count INTEGER NOT NULL DEFAULT 0,
        first_cooked_at TEXT,
        last_cooked_at TEXT,
        can_cook INTEGER NOT NULL DEFAULT 0,
        unlocked_at TEXT,
        PRIMARY KEY (profile, dish_id)
      );
      CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
      PRAGMA user_version = ${SCHEMA_VERSION};
    `);
  });
}

type ProgressRow = {
  profile: Progress['profile'];
  dish_id: string;
  seen_at: string | null;
  cooked_count: number;
  first_cooked_at: string | null;
  last_cooked_at: string | null;
  can_cook: number;
  unlocked_at: string | null;
};

export async function loadProgress(db: Database): Promise<Progress[]> {
  const rows = await db.getAllAsync<ProgressRow>("SELECT * FROM progress WHERE profile = 'cook'");
  return rows.map((r) => ({
    profile: r.profile,
    dishId: r.dish_id,
    seenAt: r.seen_at ?? undefined,
    cookedCount: r.cooked_count,
    firstCookedAt: r.first_cooked_at ?? undefined,
    lastCookedAt: r.last_cooked_at ?? undefined,
    canCook: r.can_cook === 1,
    unlockedAt: r.unlocked_at ?? undefined,
  }));
}

export async function saveProgress(db: Database, records: Progress[]) {
  if (records.length === 0) return;
  await db.withTransactionAsync(async () => {
    for (const r of records) {
      await db.runAsync(
        `INSERT OR REPLACE INTO progress
         (profile, dish_id, seen_at, cooked_count, first_cooked_at, last_cooked_at, can_cook, unlocked_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          r.profile,
          r.dishId,
          r.seenAt ?? null,
          r.cookedCount,
          r.firstCookedAt ?? null,
          r.lastCookedAt ?? null,
          r.canCook ? 1 : 0,
          r.unlockedAt ?? null,
        ],
      );
    }
  });
}

export async function loadSettings(db: Database): Promise<Partial<Record<SettingKey, string>>> {
  const rows = await db.getAllAsync<{ key: SettingKey; value: string }>('SELECT * FROM settings');
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}

export async function saveSetting(db: Database, key: SettingKey, value: string | null) {
  if (value === null) await db.runAsync('DELETE FROM settings WHERE key = ?', [key]);
  else await db.runAsync('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', [key, value]);
}

/** 요리 기록만 지운다. 나라와 언어 설정은 남긴다. */
export async function clearProgress(db: Database) {
  await db.runAsync('DELETE FROM progress', []);
}
