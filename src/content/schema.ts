import { z } from 'zod';

export const COUNTRIES = ['kr', 'jp'] as const;
export const COURSES = ['meal', 'starter', 'dessert'] as const;
export const ALLERGENS = [
  'egg',
  'milk',
  'wheat',
  'soy',
  'crustacean',
  'shellfish',
  'fish',
  'nuts',
  'sesame',
  'peanut',
  'buckwheat',
  'pork',
  'chicken',
  'beef',
] as const;

/** 화면에 경고로 보여 줄 위험. 1·2단계 요리에는 undercooked-egg, raw-fish를 두지 않는다. */
export const SAFETY = ['undercooked-egg', 'raw-fish', 'choking'] as const;

const i18n = z.strictObject({
  ko: z.string().min(1),
  ja: z.string().min(1).optional(),
  en: z.string().min(1).optional(),
});

export const categorySchema = z.strictObject({
  id: z.string().min(1),
  country: z.enum(COUNTRIES),
  course: z.enum(COURSES),
  // 화면에 보이는 이름은 한국어·일본어 둘 다 필요하다.
  name: i18n.required({ ja: true }),
  order: z.number().int(),
});

export const dishSchema = z.strictObject({
  /** 한 번 정하면 바꾸거나 다시 쓰지 않는다. 기기에 저장된 기록이 이 값을 가리킨다. */
  id: z.string().regex(/^(kr|jp)-[a-z0-9-]+$/),
  country: z.enum(COUNTRIES),
  category: z.string(),
  name: i18n.required({ ja: true }).extend({
    native: z.string().min(1),
    romanized: z.string().min(1),
  }),
  difficulty: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  requires: z.array(z.string()),
  timeMinutes: z.number().int().positive(),
  servings: z.number().int().positive(),
  ingredients: z
    .array(
      z.strictObject({
        name: i18n,
        amount: z.number().positive().optional(),
        unit: z.string().optional(),
        optional: z.boolean().optional(),
      }),
    )
    .min(1),
  steps: z.array(z.strictObject({ text: i18n })).min(1),
  tips: z.array(i18n).optional(),
  allergens: z.array(z.enum(ALLERGENS)),
  safety: z.array(z.enum(SAFETY)).optional(),
  sources: z.array(z.strictObject({ title: z.string().min(1), url: z.url().optional() })),
  /** 자료 2곳 이상과 비교하고 사람이 확인한 뒤에만 true */
  reviewed: z.boolean(),
  image: z.string().optional(),
});

export type I18n = z.infer<typeof i18n>;
export type CountryId = (typeof COUNTRIES)[number];
export type Course = (typeof COURSES)[number];
export type Allergen = (typeof ALLERGENS)[number];
export type Safety = (typeof SAFETY)[number];
export type Category = z.infer<typeof categorySchema>;
export type Dish = z.infer<typeof dishSchema>;
