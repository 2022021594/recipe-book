import type { Category, Dish } from './schema';

/** 스키마로는 잡을 수 없는 요리 사이의 관계를 검사한다. 문제 목록을 돌려준다. */
export function findContentErrors(categories: Category[], dishes: Dish[]): string[] {
  const errors: string[] = [];
  const categoryById = new Map(categories.map((c) => [c.id, c]));
  const dishById = new Map<string, Dish>();

  for (const dish of dishes) {
    if (dishById.has(dish.id)) errors.push(`중복된 요리 id: ${dish.id}`);
    dishById.set(dish.id, dish);
  }

  for (const dish of dishes) {
    const category = categoryById.get(dish.category);
    if (!category) errors.push(`${dish.id}: 없는 소분류 ${dish.category}`);
    else if (category.country !== dish.country)
      errors.push(`${dish.id}: 소분류의 나라가 다름 (${dish.category})`);
    if (!dish.id.startsWith(`${dish.country}-`)) errors.push(`${dish.id}: id와 나라가 다름`);
    for (const required of dish.requires) {
      const other = dishById.get(required);
      if (!other) errors.push(`${dish.id}: 없는 요리를 requires함 (${required})`);
      else if (other.country !== dish.country)
        errors.push(`${dish.id}: 다른 나라 요리를 requires함 (${required})`);
    }
    if (dish.reviewed && dish.sources.length < 2)
      errors.push(`${dish.id}: 검수 완료인데 참고 자료가 2개 미만`);
  }

  const state = new Map<string, 'visiting' | 'done'>();
  const visit = (id: string, path: string[]) => {
    if (state.get(id) === 'done') return;
    if (state.get(id) === 'visiting') {
      errors.push(`requires 순환: ${[...path, id].join(' → ')}`);
      return;
    }
    state.set(id, 'visiting');
    for (const required of dishById.get(id)?.requires ?? []) visit(required, [...path, id]);
    state.set(id, 'done');
  };
  for (const id of dishById.keys()) visit(id, []);

  return errors;
}
