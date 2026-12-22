import { dishes } from '@/content';
import { isUnlocked, statusOf } from '@/domain/progress';
import { createStore } from '@/state/store';

import { memoryDatabase } from './helpers/sqlite';

const dish = (id: string) => dishes.find((d) => d.id === id)!;
const open = async (db = memoryDatabase(), list = dishes) => {
  const store = await createStore(db, list, () => '2026-01-01T00:00:00.000Z');
  const status = (id: string) => statusOf(store.getState().progress.get(id));
  const unlocked = (id: string) => isUnlocked(dish(id), store.getState().progress);
  return { db, store, status, unlocked };
};

test('처음에는 뿌리 요리만 열려 있고 모두 모르는 요리다', async () => {
  const { unlocked, status } = await open();
  expect(unlocked('kr-bap')).toBe(true);
  expect(unlocked('kr-kimchi-bokkeumbap')).toBe(false);
  expect(status('kr-bap')).toBe('unknown');
});

test('잠긴 요리는 본 것으로 치지 않고 만들 수도 없다', async () => {
  const { store, status } = await open();
  await store.markSeen('kr-kimchi-bokkeumbap');
  await store.cook('kr-kimchi-bokkeumbap');
  expect(status('kr-kimchi-bokkeumbap')).toBe('unknown');
});

test('상태: 봄 → 해본 → 할 수 있는, 그리고 앱을 다시 켜도 남는다', async () => {
  const { db, store, status } = await open();
  await store.markSeen('kr-bap');
  expect(status('kr-bap')).toBe('seen');
  await store.cook('kr-bap');
  expect(status('kr-bap')).toBe('cooked');
  await store.setCanCook('kr-bap', true);
  expect(status('kr-bap')).toBe('canCook');
  await store.setCountry('jp');
  await store.setLanguage('ja');

  const again = await open(db);
  expect(again.status('kr-bap')).toBe('canCook');
  expect(again.unlocked('kr-kimchi-bokkeumbap')).toBe(true);
  expect(again.store.getState()).toMatchObject({ country: 'jp', language: 'ja' });
  expect(again.store.getState().progress.get('kr-bap')).toMatchObject({
    cookedCount: 1,
    firstCookedAt: '2026-01-01T00:00:00.000Z',
  });
});

test('만들었어요를 되돌리면 그때 열린 요리도 다시 잠긴다', async () => {
  const { store, status, unlocked } = await open();
  await store.cook('kr-bap');
  expect(store.getState().lastCook?.unlockedIds).toEqual(['kr-kimchi-bokkeumbap']);
  await store.undoCook();
  expect(status('kr-bap')).toBe('unknown');
  expect(unlocked('kr-kimchi-bokkeumbap')).toBe(false);
  expect(store.getState().lastCook).toBeNull();
});

test('이미 해본 요리를 또 만들고 되돌려도 해금은 유지된다', async () => {
  const { store, unlocked } = await open();
  await store.cook('kr-bap');
  store.dismissUndo();
  await store.cook('kr-bap');
  await store.undoCook();
  expect(store.getState().progress.get('kr-bap')?.cookedCount).toBe(1);
  expect(unlocked('kr-kimchi-bokkeumbap')).toBe(true);
});

test('선언을 취소해도 한 번 열린 요리는 계속 열려 있다', async () => {
  const { store, unlocked } = await open();
  await store.setCanCook('kr-doenjang-guk', true);
  await store.setCanCook('kr-doenjang-guk', false);
  expect(unlocked('kr-kimchi-jjigae')).toBe(true);
});

test('잠긴 요리를 할 수 있다고 선언해 앞 단계를 건너뛸 수 있다', async () => {
  const { store, status, unlocked } = await open();
  await store.setCanCook('jp-tonjiru', true);
  expect(unlocked('jp-tonjiru')).toBe(true);
  expect(status('jp-tonjiru')).toBe('canCook');
});

test('업데이트로 requires가 바뀌어도 이미 열린 요리는 잠기지 않는다', async () => {
  const { db } = await open();
  const changed = dishes.map((d) => (d.id === 'kr-doenjang-guk' ? { ...d, requires: ['kr-bap'] } : d));
  const { store } = await open(db, changed);
  expect(isUnlocked(changed.find((d) => d.id === 'kr-doenjang-guk')!, store.getState().progress)).toBe(true);
});

test('되돌려도 그 사이에 열어 본 요리는 잠기지 않는다', async () => {
  const { store, unlocked } = await open();
  await store.cook('kr-bap');
  await store.markSeen('kr-kimchi-bokkeumbap');
  await store.undoCook();
  expect(unlocked('kr-kimchi-bokkeumbap')).toBe(true);
});

test('두 번 눌러도 한 번만 기록하고 새로 열린 요리를 잃지 않는다', async () => {
  const { store } = await open();
  await Promise.all([store.cook('kr-bap'), store.cook('kr-bap'), store.markSeen('kr-bap')]);
  expect(store.getState().progress.get('kr-bap')).toMatchObject({ cookedCount: 1, seenAt: expect.any(String) });
  expect(store.getState().lastCook?.unlockedIds).toEqual(['kr-kimchi-bokkeumbap']);
});

test('저장에 실패하면 화면 상태를 바꾸지 않고 알린다', async () => {
  const { db, store, status } = await open();
  jest.spyOn(console, 'error').mockImplementation(() => {});
  const run = db.runAsync;
  db.runAsync = async () => Promise.reject(new Error('disk full'));
  await store.cook('kr-bap');
  expect(status('kr-bap')).toBe('unknown');
  expect(store.getState().saveFailed).toBe(true);
  db.runAsync = run;
  await store.cook('kr-bap');
  expect(status('kr-bap')).toBe('cooked');
  expect(store.getState().saveFailed).toBe(false);
});

test('기록 초기화는 기록만 지우고 설정은 남긴다', async () => {
  const { db, store, status, unlocked } = await open();
  await store.setCountry('kr');
  await store.cook('kr-bap');
  await store.reset();
  expect(status('kr-bap')).toBe('unknown');
  expect(unlocked('kr-kimchi-bokkeumbap')).toBe(false);
  expect((await open(db)).store.getState().country).toBe('kr');
});
