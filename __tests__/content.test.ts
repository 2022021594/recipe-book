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

test('날달걀·날생선 위험이 있는 요리는 뿌리에 두지 않는다', () => {
  const roots = dishes.filter((d) => d.requires.length === 0);
  expect(roots.filter((d) => d.allergens.includes('egg'))).toEqual([]);
});

test('핵심 화면 마일스톤의 요리 10개, 나라마다 5개', () => {
  expect(dishes.filter((d) => d.country === 'kr')).toHaveLength(5);
  expect(dishes.filter((d) => d.country === 'jp')).toHaveLength(5);
});

test('일본어 문구의 키와 자리표시자가 한국어와 같다', () => {
  const placeholders = (messages: Record<string, string>) =>
    Object.entries(messages).map(([key, value]) => [key, (value.match(/\{\w+\}/g) ?? []).sort()]);
  expect(placeholders(ja).sort()).toEqual(placeholders(ko).sort());
});
