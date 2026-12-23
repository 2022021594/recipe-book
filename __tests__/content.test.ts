import { categories, dishes } from '@/content';
import { categorySchema, dishSchema, type Dish } from '@/content/schema';
import { findContentErrors } from '@/content/validate';
import ja from '@/i18n/ja.json';
import ko from '@/i18n/ko.json';

test('콘텐츠가 스키마를 지킨다', () => {
  for (const category of categories) categorySchema.parse(category);
  for (const dish of dishes) dishSchema.parse(dish);
});

test('requires가 없는 요리를 가리키거나 순환하지 않는다', () => {
  expect(findContentErrors(categories, dishes)).toEqual([]);
});

test('검사기가 없는 요리와 순환을 잡아낸다', () => {
  const [a, b] = dishes.filter((d) => d.category === 'kr-guk');
  const cyclic: Dish[] = [{ ...a, requires: [b.id] }, { ...b, requires: [a.id] }];
  expect(findContentErrors(categories, cyclic).join()).toContain('순환');
  expect(findContentErrors(categories, [{ ...a, requires: ['kr-none'] }]).join()).toContain('kr-none');
});

test('덜 익은 달걀·날생선 요리는 1·2단계에 두지 않는다', () => {
  const early = dishes.filter((d) => d.difficulty <= 2 || d.requires.length === 0);
  const risky = early.filter((d) => d.safety?.some((s) => s === 'undercooked-egg' || s === 'raw-fish'));
  expect(risky.map((d) => d.id)).toEqual([]);
});

test('1.0 초안 요리 36개, 나라마다 18개', () => {
  expect(dishes.filter((d) => d.country === 'kr')).toHaveLength(18);
  expect(dishes.filter((d) => d.country === 'jp')).toHaveLength(18);
});

test('요리 이름·재료·순서·팁에 한국어와 일본어가 모두 있다', () => {
  const missing: string[] = [];
  for (const d of dishes) {
    const texts = [d.name, ...d.ingredients.map((i) => i.name), ...d.steps.map((s) => s.text), ...(d.tips ?? [])];
    texts.forEach((t, i) => {
      if (!t.ko || !t.ja) missing.push(`${d.id}#${i}`);
    });
  }
  expect(missing).toEqual([]);
});

test('소분류마다 단계가 1부터 이어진다', () => {
  for (const d of dishes) {
    const levels = d.requires.map((id) => dishes.find((o) => o.id === id)?.difficulty ?? 0);
    if (d.requires.length === 0) expect([d.id, d.difficulty]).toEqual([d.id, 1]);
    else expect([d.id, d.difficulty]).toEqual([d.id, Math.max(...levels) + 1]);
  }
});

test('일본어 문구의 키와 자리표시자가 한국어와 같다', () => {
  const placeholders = (messages: Record<string, string>) =>
    Object.entries(messages).map(([key, value]) => [key, (value.match(/\{\w+\}/g) ?? []).sort()]);
  expect(placeholders(ja).sort()).toEqual(placeholders(ko).sort());
});
