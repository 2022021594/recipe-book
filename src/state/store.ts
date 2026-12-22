import type { CountryId, Dish } from '@/content/schema';
import * as domain from '@/domain/progress';
import type { Progress, ProgressMap } from '@/domain/progress';
import * as storage from '@/storage/database';
import type { Database } from '@/storage/database';

export type Language = 'ko' | 'ja';

export type LastCook = { dishId: string; before: Progress; unlockedIds: string[] };

export type AppState = {
  progress: ProgressMap;
  country: CountryId | null;
  /** null이면 기기 언어를 따른다 */
  language: Language | null;
  /** 되돌리기가 가능한 마지막 "만들었어요" */
  lastCook: LastCook | null;
  /** 마지막 저장이 실패했는지 */
  saveFailed: boolean;
};

export type Store = Awaited<ReturnType<typeof createStore>>;

export async function createStore(
  db: Database,
  dishes: Dish[],
  now: () => string = () => new Date().toISOString(),
) {
  await storage.migrate(db);
  const settings = await storage.loadSettings(db);
  const progress = new Map((await storage.loadProgress(db)).map((r) => [r.dishId, r]));
  const dishById = new Map(dishes.map((d) => [d.id, d]));

  const opened = domain.newUnlocks(dishes, progress, now());
  await storage.saveProgress(db, opened);
  for (const r of opened) progress.set(r.dishId, r);

  let state: AppState = {
    progress,
    country: settings.country === 'kr' || settings.country === 'jp' ? settings.country : null,
    language: settings.language === 'ko' || settings.language === 'ja' ? settings.language : null,
    lastCook: null,
    saveFailed: false,
  };
  const listeners = new Set<() => void>();
  const set = (patch: Partial<AppState>) => {
    state = { ...state, ...patch };
    listeners.forEach((l) => l());
  };

  // 연달아 눌러도 앞의 저장이 끝난 상태에서 계산하도록 한 줄로 세운다.
  let queue = Promise.resolve();
  const enqueue = (task: () => Promise<void>) => {
    queue = queue.then(task).catch((error) => {
      console.error(error);
      set({ saveFailed: true });
    });
    return queue;
  };

  /** 바뀐 기록을 새로 열린 요리와 함께 저장한 뒤 화면에 반영한다. */
  const commit = async (changed: Progress[]) => {
    const next = new Map(state.progress);
    for (const r of changed) next.set(r.dishId, r);
    const unlocked = domain.newUnlocks(dishes, next, now());
    for (const r of unlocked) next.set(r.dishId, r);
    const ids = new Set([...changed, ...unlocked].map((r) => r.dishId));
    await storage.saveProgress(db, [...ids].map((id) => next.get(id)!));
    set({ progress: next, saveFailed: false });
    return unlocked.map((r) => r.dishId);
  };

  const recordOf = (id: string) => state.progress.get(id) ?? domain.emptyProgress(id);
  const canOpen = (id: string) => {
    const dish = dishById.get(id);
    return !!dish && domain.isUnlocked(dish, state.progress);
  };

  return {
    getState: () => state,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },

    setCountry: (country: CountryId) =>
      enqueue(async () => {
        await storage.saveSetting(db, 'country', country);
        set({ country, saveFailed: false });
      }),

    setLanguage: (language: Language | null) =>
      enqueue(async () => {
        await storage.saveSetting(db, 'language', language);
        set({ language, saveFailed: false });
      }),

    /** 잠긴 요리의 안내만 본 것은 "본 것"으로 치지 않는다. */
    markSeen: (dishId: string) =>
      enqueue(async () => {
        const record = recordOf(dishId);
        if (record.seenAt || !canOpen(dishId)) return;
        await commit([domain.markSeen(record, now())]);
      }),

    cook: (dishId: string) =>
      enqueue(async () => {
        // 되돌리기 버튼이 떠 있는 동안의 같은 요리는 두 번 누른 것으로 본다.
        if (!canOpen(dishId) || state.lastCook?.dishId === dishId) return;
        const before = recordOf(dishId);
        const unlockedIds = await commit([domain.cook(before, now())]);
        set({ lastCook: { dishId, before, unlockedIds } });
      }),

    undoCook: () =>
      enqueue(async () => {
        const last = state.lastCook;
        if (!last) return;
        const changed = new Map<string, Progress>();
        changed.set(last.dishId, domain.uncook(recordOf(last.dishId), last.before));
        // 그 사이에 열어 본 요리는 계속 열어 둔다.
        for (const id of last.unlockedIds) {
          const record = recordOf(id);
          if (!record.seenAt) changed.set(id, { ...record, unlockedAt: undefined });
        }
        await commit([...changed.values()]);
        set({ lastCook: null });
      }),

    dismissUndo: () => set({ lastCook: null }),
    dismissError: () => set({ saveFailed: false }),

    setCanCook: (dishId: string, canCook: boolean) =>
      enqueue(async () => {
        // 선언을 바꾼 뒤에는 이전 "만들었어요"를 되돌리면 해금 계산이 꼬일 수 있다.
        set({ lastCook: null });
        await commit([{ ...recordOf(dishId), canCook }]);
      }),

    reset: () =>
      enqueue(async () => {
        await storage.clearProgress(db);
        set({ progress: new Map(), lastCook: null });
        await commit([]);
      }),
  };
}
