import type { Language } from '@/state/store';

/** 데이터의 단위는 한국어로 적고, 일본어 화면에서는 이 표로 바꿔 보여 준다. */
const UNIT_JA: Record<string, string> = {
  개: '個',
  공기: '杯',
  꼬집: 'つまみ',
  대: '本',
  마리: '尾',
  모: '丁',
  약간: '少々',
  인분: '人分',
  작은술: '小さじ',
  장: '枚',
  조각: '切れ',
  줄기: '本',
  줌: 'つかみ',
  컵: 'カップ',
  큰술: '大さじ',
  토막: '切れ',
};

/** 한국어와 달리 일본어는 大さじ1처럼 단위를 숫자 앞에 쓰는 것이 있다. */
const UNIT_BEFORE_NUMBER_JA = new Set(['大さじ', '小さじ']);

export function formatAmount(amount: number | undefined, unit: string | undefined, language: Language): string {
  const label = unit === undefined ? '' : language === 'ja' ? (UNIT_JA[unit] ?? unit) : unit;
  const number = amount === undefined ? '' : formatNumber(amount);
  if (language === 'ja' && UNIT_BEFORE_NUMBER_JA.has(label)) return `${label}${number}`;
  return `${number}${label}`;
}

/** 1보다 작은 양은 0.3대처럼 쓰지 않고 1/3처럼 분수로 보여 준다. */
const FRACTIONS: [number, string][] = [
  [0.25, '1/4'],
  [1 / 3, '1/3'],
  [0.5, '1/2'],
  [2 / 3, '2/3'],
  [0.75, '3/4'],
];

function formatNumber(amount: number): string {
  if (amount >= 1) return String(amount);
  const close = FRACTIONS.find(([value]) => Math.abs(value - amount) < 0.04);
  return close ? close[1] : String(amount);
}
