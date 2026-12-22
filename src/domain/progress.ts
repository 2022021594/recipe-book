import type { Dish } from '@/content/schema';

export type Profile = 'cook' | 'eat'; // 1.0은 'cook'만 사용

export type Progress = {
  profile: Profile;
  dishId: string;
  seenAt?: string;
  cookedCount: number;
  firstCookedAt?: string;
  lastCookedAt?: string;
  canCook: boolean;
  unlockedAt?: string;
};

export type ProgressMap = ReadonlyMap<string, Progress>;
export type DishStatus = 'unknown' | 'seen' | 'cooked' | 'canCook';

export const PROFILE: Profile = 'cook';

export function emptyProgress(dishId: string): Progress {
  return { profile: PROFILE, dishId, cookedCount: 0, canCook: false };
}

export function statusOf(record: Progress | undefined): DishStatus {
  if (record?.canCook) return 'canCook';
  if (record && record.cookedCount > 0) return 'cooked';
  if (record?.seenAt) return 'seen';
  return 'unknown';
}

function isDone(record: Progress | undefined) {
  return !!record && (record.canCook || record.cookedCount > 0);
}

export function isUnlocked(dish: Dish, progress: ProgressMap): boolean {
  const own = progress.get(dish.id);
  if (own?.unlockedAt || isDone(own)) return true;
  return dish.requires.every((id) => isDone(progress.get(id)));
}

/**
 * 지금 열려 있는 요리에 unlockedAt을 남긴다. 한 번 남기면 지우지 않으므로
 * 나중에 선언을 취소하거나 업데이트로 requires가 바뀌어도 다시 잠기지 않는다.
 * 바뀐 기록만 돌려준다.
 */
export function newUnlocks(dishes: Dish[], progress: ProgressMap, now: string): Progress[] {
  return dishes
    .filter((d) => !progress.get(d.id)?.unlockedAt && isUnlocked(d, progress))
    .map((d) => ({ ...(progress.get(d.id) ?? emptyProgress(d.id)), unlockedAt: now }));
}

export function markSeen(record: Progress, now: string): Progress {
  return record.seenAt ? record : { ...record, seenAt: now };
}

export function cook(record: Progress, now: string): Progress {
  return {
    ...record,
    cookedCount: record.cookedCount + 1,
    firstCookedAt: record.firstCookedAt ?? now,
    lastCookedAt: now,
  };
}

/** cook() 한 번만 되돌린다. 그 사이에 바뀐 다른 값(seenAt 등)은 그대로 둔다. */
export function uncook(current: Progress, before: Progress): Progress {
  return {
    ...current,
    cookedCount: Math.max(0, current.cookedCount - 1),
    firstCookedAt: before.firstCookedAt,
    lastCookedAt: before.lastCookedAt,
  };
}
