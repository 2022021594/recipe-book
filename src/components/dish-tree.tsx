import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { dishById } from '@/content';
import type { Dish } from '@/content/schema';
import { isUnlocked, statusOf } from '@/domain/progress';
import { localize } from '@/i18n';
import { useStore } from '@/state/context';

import { statusIcons, useColors } from './theme';

/**
 * 한 소분류의 트리. 같은 소분류 안의 첫 번째 선행 요리 아래에 들여 쓴다.
 * 다른 소분류의 선행 요리는 요리 이름 아래 문구로 보여 준다.
 */
export function DishTree({ dishes, onSelect }: { dishes: Dish[]; onSelect: (id: string) => void }) {
  const ids = new Set(dishes.map((d) => d.id));
  const parentOf = (dish: Dish) => dish.requires.find((id) => ids.has(id));
  const branch = (parent: string | undefined, depth: number): React.ReactNode[] =>
    dishes
      .filter((d) => parentOf(d) === parent)
      .flatMap((d) => [
        <Node key={d.id} dish={d} depth={depth} onSelect={onSelect} />,
        ...branch(d.id, depth + 1),
      ]);
  return <View style={styles.tree}>{branch(undefined, 0)}</View>;
}

function Node({ dish, depth, onSelect }: { dish: Dish; depth: number; onSelect: (id: string) => void }) {
  const colors = useColors();
  const { state, language, t } = useStore();
  const unlocked = isUnlocked(dish, state.progress);
  const status = unlocked ? statusOf(state.progress.get(dish.id)) : 'locked';
  const color = colors.status[status];
  const name = localize(dish.name, language);
  const statusLabel = t(`status.${status}`);
  const requires = dish.requires
    .map((id) => dishById.get(id))
    .filter((d) => d !== undefined)
    .map((d) => localize(d.name, language))
    .join(', ');
  const caption = requires ? `${statusLabel} · ${t('needsFirst', { names: requires })}` : statusLabel;

  return (
    <View style={[styles.row, { marginLeft: depth * 24 }]}>
      {depth > 0 && <Ionicons name="return-down-forward" size={18} color={colors.muted} />}
      <Pressable
        testID={`dish-${dish.id}`}
        accessibilityRole="button"
        accessibilityLabel={`${name}, ${caption}`}
        onPress={() => onSelect(dish.id)}
        style={({ pressed }) => [
          styles.card,
          { backgroundColor: colors.card, borderColor: color },
          pressed && styles.pressed,
        ]}>
        <Ionicons name={statusIcons[status]} size={24} color={color} />
        <View style={styles.texts}>
          <Text style={[styles.name, { color: unlocked ? colors.text : colors.muted }]}>{name}</Text>
          <Text style={[styles.caption, { color }]}>{caption}</Text>
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  tree: { gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  card: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderWidth: 2,
    borderRadius: 14,
  },
  pressed: { opacity: 0.6 },
  texts: { flex: 1, gap: 2 },
  name: { fontSize: 17, fontWeight: '600' },
  caption: { fontSize: 13 },
});
