import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { dishById } from '@/content';
import { localize } from '@/i18n';
import { useStore } from '@/state/context';

import { useColors } from './theme';

export const UNDO_MILLISECONDS = 6000;

export function UndoBanner() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { store, state, language, t } = useStore();
  const last = state.lastCook;

  useEffect(() => {
    if (!last) return;
    const timer = setTimeout(store.dismissUndo, UNDO_MILLISECONDS);
    return () => clearTimeout(timer);
  }, [last, store]);

  if (!last && !state.saveFailed) return null;
  const nameOf = (id: string) => {
    const dish = dishById.get(id);
    return dish ? localize(dish.name, language) : id;
  };

  return (
    <View
      accessibilityLiveRegion="polite"
      style={[styles.banner, { bottom: insets.bottom + 12, backgroundColor: colors.text }]}>
      <View style={styles.texts}>
        {state.saveFailed ? (
          <Text style={[styles.title, { color: colors.background }]}>{t('saveFailed')}</Text>
        ) : (
          last && (
            <>
              <Text style={[styles.title, { color: colors.background }]}>
                {t('recorded', { name: nameOf(last.dishId) })}
              </Text>
              {last.unlockedIds.length > 0 && (
                <Text style={{ color: colors.background }}>
                  {t('newlyOpened', { names: last.unlockedIds.map(nameOf).join(', ') })}
                </Text>
              )}
            </>
          )
        )}
      </View>
      {last && !state.saveFailed && (
        <Pressable accessibilityRole="button" onPress={store.undoCook} hitSlop={12}>
          <Text style={[styles.undo, { color: colors.background }]}>{t('undo')}</Text>
        </Pressable>
      )}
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
  undo: { fontWeight: '700', textDecorationLine: 'underline' },
});
