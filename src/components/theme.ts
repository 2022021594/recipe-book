import { useColorScheme } from 'react-native';

import type { DishStatus } from '@/domain/progress';

const light = {
  background: '#FFF8EF',
  card: '#FFFFFF',
  text: '#2B2118',
  muted: '#6F6258',
  border: '#E6D9C8',
  primary: '#B4451F',
  onPrimary: '#FFFFFF',
  warning: '#FFF0C2',
  status: { locked: '#8A827A', unknown: '#5B6C8F', seen: '#A45A00', cooked: '#2E7D47', canCook: '#7A3FB5' },
};

const dark: typeof light = {
  background: '#171310',
  card: '#241E19',
  text: '#F5EDE3',
  muted: '#B8AB9D',
  border: '#3D342B',
  primary: '#F08A5D',
  onPrimary: '#1D1109',
  warning: '#4A3B12',
  status: { locked: '#8F877F', unknown: '#9DB0D8', seen: '#E8A24A', cooked: '#6FCF8E', canCook: '#C59BF0' },
};

export function useColors() {
  return useColorScheme() === 'dark' ? dark : light;
}

/** 상태는 색만이 아니라 아이콘과 문구로도 구분한다. */
export const statusIcons = {
  locked: 'lock-closed',
  unknown: 'help-circle-outline',
  seen: 'eye-outline',
  cooked: 'checkmark-circle',
  canCook: 'star',
} as const satisfies Record<DishStatus | 'locked', string>;
