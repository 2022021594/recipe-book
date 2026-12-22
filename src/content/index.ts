import categoriesJson from './data/categories.json';
import jpJson from './data/jp.json';
import krJson from './data/kr.json';
import type { Category, Dish } from './schema';

// 형태와 관계 검사는 테스트(__tests__/content.test.ts)에서 한다.
export const categories = categoriesJson as Category[];
export const dishes = [...krJson, ...jpJson] as Dish[];
export const dishById: ReadonlyMap<string, Dish> = new Map(dishes.map((d) => [d.id, d]));
