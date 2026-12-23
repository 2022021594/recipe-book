import { formatAmount } from '@/i18n/units';

test('한국어 화면은 숫자 뒤에 단위를 붙인다', () => {
  expect(formatAmount(1, '큰술', 'ko')).toBe('1큰술');
  expect(formatAmount(150, 'g', 'ko')).toBe('150g');
  expect(formatAmount(undefined, '약간', 'ko')).toBe('약간');
});

test('일본어 화면은 단위를 바꾸고 大さじ·小さじ는 숫자 앞에 둔다', () => {
  expect(formatAmount(1, '큰술', 'ja')).toBe('大さじ1');
  expect(formatAmount(2, '개', 'ja')).toBe('2個');
  expect(formatAmount(undefined, '약간', 'ja')).toBe('少々');
});

test('1보다 작은 양은 분수로 보여 준다', () => {
  expect(formatAmount(0.3, '대', 'ko')).toBe('1/3대');
  expect(formatAmount(0.5, '작은술', 'ja')).toBe('小さじ1/2');
  expect(formatAmount(1.5, '컵', 'ko')).toBe('1.5컵');
});
