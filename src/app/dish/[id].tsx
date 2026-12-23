import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, type ReactNode } from 'react';
import { Alert, Linking, ScrollView, StyleSheet, Text, View } from 'react-native';

import { statusIcons, useColors } from '@/components/theme';
import { Button } from '@/components/ui';
import { dishById } from '@/content';
import type { Dish } from '@/content/schema';
import { isUnlocked, statusOf } from '@/domain/progress';
import { localize } from '@/i18n';
import { formatAmount } from '@/i18n/units';
import { useStore } from '@/state/context';

export default function DishScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useColors();
  const { t } = useStore();
  const dish = dishById.get(id);
  if (!dish) return <Text style={[styles.content, { color: colors.text }]}>{t('notFound')}</Text>;
  return <DishDetail dish={dish} />;
}

function DishDetail({ dish }: { dish: Dish }) {
  const colors = useColors();
  const { store, state, language, t } = useStore();
  const record = state.progress.get(dish.id);
  const unlocked = isUnlocked(dish, state.progress);
  const status = unlocked ? statusOf(record) : 'locked';
  const name = localize(dish.name, language);
  const text = { color: colors.text };
  const muted = { color: colors.muted };

  useEffect(() => {
    if (unlocked) store.markSeen(dish.id);
  }, [dish.id, unlocked, store]);

  const declareCanCook = () => {
    if (unlocked) return void store.setCanCook(dish.id, !record?.canCook);
    Alert.alert(t('skipTitle'), t('skipMessage', { name }), [
      { text: t('cancel'), style: 'cancel' },
      { text: t('confirm'), onPress: () => store.setCanCook(dish.id, true) },
    ]);
  };

  const header = (
    <View style={styles.header}>
      <Text accessibilityRole="header" style={[styles.title, text]}>
        {name}
      </Text>
      <Text style={muted}>
        {dish.name.native === name ? '' : `${dish.name.native} · `}
        {dish.name.romanized}
      </Text>
      <View style={styles.status}>
        <Ionicons name={statusIcons[status]} size={18} color={colors.status[status]} />
        <Text style={{ color: colors.status[status], fontWeight: '600' }}>{t(`status.${status}`)}</Text>
        {!!record?.cookedCount && <Text style={muted}>{t('cookedCount', { count: record.cookedCount })}</Text>}
      </View>
    </View>
  );

  if (!unlocked) {
    const names = dish.requires
      .map((required) => dishById.get(required))
      .filter((d) => d !== undefined)
      .map((d) => localize(d.name, language))
      .join(', ');
    return (
      <ScrollView contentContainerStyle={styles.content}>
        <Stack.Screen options={{ title: name }} />
        {header}
        <Text style={[styles.heading, text]}>{t('lockedTitle')}</Text>
        <Text style={[styles.body, text]}>{t('lockedMessage', { names })}</Text>
        <Button variant="secondary" label={t('canCook')} onPress={declareCanCook} />
      </ScrollView>
    );
  }

  const justCooked = state.lastCook?.dishId === dish.id;
  const note = t('recipeLanguageNote');

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: name }} />
      {header}
      <Text style={muted}>
        {[
          t('difficulty', { level: dish.difficulty }),
          t('minutes', { minutes: dish.timeMinutes }),
          t('servings', { servings: dish.servings }),
        ].join(' · ')}
      </Text>
      {!dish.reviewed && (
        <Text style={[styles.notice, text, { backgroundColor: colors.warning }]}>{t('draft')}</Text>
      )}
      {!!note && <Text style={muted}>{note}</Text>}

      {!!dish.safety?.length && (
        <Section title={t('safetyWarning')}>
          {dish.safety.map((risk) => (
            <Text key={risk} style={[styles.notice, text, { backgroundColor: colors.warning }]}>
              {t(`safety.${risk}`)}
            </Text>
          ))}
        </Section>
      )}

      <Section title={t('allergens')}>
        <Text style={[styles.body, text]}>
          {dish.allergens.length
            ? dish.allergens.map((a) => t(`allergen.${a}`)).join(', ')
            : t('noAllergens')}
        </Text>
        <Text style={muted}>{t('allergenNote')}</Text>
      </Section>

      <Section title={t('ingredients')}>
        {dish.ingredients.map((ingredient) => (
          <View key={ingredient.name.ko} style={[styles.ingredient, { borderColor: colors.border }]}>
            <Text style={[styles.body, styles.flex, text]}>
              {localize(ingredient.name, language)}
              {ingredient.optional ? ` (${t('optional')})` : ''}
            </Text>
            <Text style={[styles.body, muted]}>
              {formatAmount(ingredient.amount, ingredient.unit, language)}
            </Text>
          </View>
        ))}
      </Section>

      <Section title={t('steps')}>
        {dish.steps.map((step, index) => (
          <View key={index} style={styles.step}>
            <Text style={[styles.body, styles.number, { color: colors.primary }]}>{index + 1}</Text>
            <Text style={[styles.body, styles.flex, text]}>{localize(step.text, language)}</Text>
          </View>
        ))}
      </Section>

      {!!dish.tips?.length && (
        <Section title={t('tips')}>
          {dish.tips.map((tip, index) => (
            <Text key={index} style={[styles.body, text]}>
              • {localize(tip, language)}
            </Text>
          ))}
        </Section>
      )}

      {dish.sources.length > 0 && (
        <Section title={t('sources')}>
          {dish.sources.map(({ title, url }) => (
            <Text
              key={title}
              accessibilityRole={url ? 'link' : 'text'}
              onPress={url ? () => Linking.openURL(url) : undefined}
              style={[styles.body, { color: url ? colors.primary : colors.text }]}>
              {title}
            </Text>
          ))}
        </Section>
      )}

      <Button
        label={justCooked ? t('cookedDone') : t('cooked')}
        disabled={justCooked}
        onPress={() => store.cook(dish.id)}
      />
      <Button
        variant="secondary"
        label={record?.canCook ? t('canCookDone') : t('canCook')}
        onPress={declareCanCook}
      />
    </ScrollView>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  const colors = useColors();
  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={[styles.heading, { color: colors.text }]}>
        {title}
      </Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 14, paddingBottom: 140 },
  header: { gap: 4 },
  title: { fontSize: 28, fontWeight: '700' },
  status: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  notice: { padding: 12, borderRadius: 10, overflow: 'hidden' },
  section: { gap: 8, marginTop: 8 },
  heading: { fontSize: 20, fontWeight: '700' },
  body: { fontSize: 16, lineHeight: 24 },
  flex: { flex: 1 },
  ingredient: { flexDirection: 'row', gap: 12, borderBottomWidth: StyleSheet.hairlineWidth, paddingVertical: 4 },
  step: { flexDirection: 'row', gap: 10 },
  number: { width: 20, fontWeight: '700' },
});
