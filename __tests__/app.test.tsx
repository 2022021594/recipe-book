import { act, fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { Alert } from 'react-native';

import { UNDO_MILLISECONDS } from '@/components/undo-banner';

jest.mock('expo-sqlite', () => ({
  openDatabaseAsync: async () => require('./helpers/sqlite').memoryDatabase(),
}));
jest.mock('expo-localization', () => ({ getLocales: () => [{ languageCode: 'ko' }] }));

const press = async (target: ReturnType<typeof screen.getByText>) => {
  await fireEvent.press(target);
  await act(async () => {
    await jest.advanceTimersByTimeAsync(500);
  });
};

test('나라 선택 → 트리 → 상세 → 기록 → 되돌리기 → 일본어 전환', async () => {
  await renderRouter('./src/app');

  expect(await screen.findByText('어느 나라 요리부터 시작할까요?')).toBeTruthy();
  await press(screen.getByText('한국'));

  expect(await screen.findByTestId('dish-kr-bap')).toBeTruthy();
  expect(screen.getByLabelText('김치볶음밥, 잠김 · 밥 짓기 다음')).toBeTruthy();
  expect(screen.queryByText('디저트')).toBeNull();

  await press(screen.getByTestId('dish-kr-kimchi-bokkeumbap'));
  expect(screen.getByText('먼저 밥 짓기 요리를 만들어 보세요.')).toBeTruthy();
  expect(screen.queryByText('재료')).toBeNull();
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await press(screen.getByText('할 수 있어요'));
  expect(alert).toHaveBeenCalledWith('이미 할 수 있나요?', expect.any(String), expect.any(Array));
  const { router } = require('expo-router');
  await act(async () => router.back());

  await press(screen.getByTestId('dish-kr-bap'));
  expect(screen.getByText('재료')).toBeTruthy();
  expect(screen.getByText('안 해본 요리')).toBeTruthy();
  await press(screen.getByText('만들었어요'));
  expect(screen.getByText('새로 열림: 김치볶음밥')).toBeTruthy();
  expect(screen.getByText('1번 만들었어요')).toBeTruthy();
  await press(screen.getByText('되돌리기'));
  expect(screen.queryByText('1번 만들었어요')).toBeNull();

  await press(screen.getByText('만들었어요'));
  await act(async () => {
    await jest.advanceTimersByTimeAsync(UNDO_MILLISECONDS);
  });
  expect(screen.queryByText('되돌리기')).toBeNull();

  await act(async () => router.back());
  expect(screen.getByLabelText('밥 짓기, 해본 요리')).toBeTruthy();

  await press(screen.getByLabelText('설정'));
  await press(screen.getByText('日本語'));
  expect(screen.getByText('安全のご案内')).toBeTruthy();
});
