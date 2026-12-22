import { useEffect } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { dishById } from '@/content';
import { localize } from '@/i18n';
import { useStore } from '@/state/context';

import { useColors } from './theme';

export const UNDO_MILLISECONDS = 6000;
/** VoiceOver로는 버튼을 찾아가는 데 시간이 더 걸린다. */
const SCREEN_READER_UNDO_MILLISECONDS = 30000;

export function UndoBanner() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { store, state, language, t } = useStore();
  const last = state.lastCook;

  const nameOf = (id: string) => {
    const dish = dishById.get(id);
    return dish ? localize(dish.name, language) : id;
  };
  const recorded = last ? t('recorded', { name: nameOf(last.dishId) }) : '';
  const opened = last?.unlockedIds.length
    ? t('newlyOpened', { names: last.unlockedIds.map(nameOf).join(', ') })
    : '';
  const message = state.saveFailed ? t('saveFailed') : recorded;
  const detail = state.saveFailed ? '' : opened;

  // accessibilityLiveRegion은 iOS에서 동작하지 않으므로 직접 읽어 준다.
  useEffect(() => {
    if (message) AccessibilityInfo.announceForAccessibility(`${message} ${detail}`);
  }, [message, detail]);

  useEffect(() => {
    if (!last) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let cancelled = false;
    AccessibilityInfo.isScreenReaderEnabled().then((screenReader) => {
      if (cancelled) return;
      const delay = screenReader ? SCREEN_READER_UNDO_MILLISECONDS : UNDO_MILLISECONDS;
      timer = setTimeout(store.dismissUndo, delay);
    });
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [last, store]);

  if (!message) return null;

  return (
    <View style={[styles.banner, { bottom: insets.bottom + 12, backgroundColor: colors.text }]}>
      <View style={styles.texts}>
        <Text style={[styles.title, { color: colors.background }]}>{message}</Text>
        {!!detail && <Text style={{ color: colors.background }}>{detail}</Text>}
      </View>
      <Pressable
        accessibilityRole="button"
        onPress={state.saveFailed ? store.dismissError : store.undoCook}
        hitSlop={12}>
        <Text style={[styles.action, { color: colors.background }]}>
          {t(state.saveFailed ? 'close' : 'undo')}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    position: 'absolute',
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 14,
  },
  texts: { flex: 1, gap: 4 },
  title: { fontWeight: '700' },
  action: { fontWeight: '700', textDecorationLine: 'underline' },
});
