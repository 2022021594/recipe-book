import { Ionicons } from '@expo/vector-icons';
import { Redirect, router, Stack } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { DishTree } from '@/components/dish-tree';
import { useColors } from '@/components/theme';
import { Segmented } from '@/components/ui';
import { categories, dishes } from '@/content';
import { COUNTRIES, COURSES, type Course } from '@/content/schema';
import { localize } from '@/i18n';
import { useStore } from '@/state/context';

export default function HomeScreen() {
  const colors = useColors();
  const { store, state, language, t } = useStore();
  const [course, setCourse] = useState<Course>('meal');
  const country = state.country;
  if (!country) return <Redirect href="/country" />;

  // 요리가 있는 코스와 소분류만 보여 준다 (빈 "준비 중" 자리를 만들지 않는다).
  const sections = categories
    .filter((c) => c.country === country)
    .sort((a, b) => a.order - b.order)
    .map((category) => ({ category, dishes: dishes.filter((d) => d.category === category.id) }))
    .filter((section) => section.dishes.length > 0);
  const courses = COURSES.filter((c) => sections.some((s) => s.category.course === c));
  const selected = courses.includes(course) ? course : courses[0];

  return (
    <>
      <Stack.Screen
        options={{
          headerRight: () => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('settings')}
              hitSlop={12}
              onPress={() => router.push('/settings')}>
              <Ionicons name="settings-outline" size={24} color={colors.primary} />
            </Pressable>
          ),
        }}
      />
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.content}>
        <Segmented
          options={COUNTRIES.map((c) => ({ value: c, label: t(`country.${c}`) }))}
          value={country}
          onChange={store.setCountry}
        />
        <Segmented
          options={courses.map((c) => ({ value: c, label: t(`course.${c}`) }))}
          value={selected}
          onChange={setCourse}
        />
        {sections
          .filter((s) => s.category.course === selected)
          .map((section) => (
            <View key={section.category.id} style={styles.section}>
              <Text accessibilityRole="header" style={[styles.heading, { color: colors.text }]}>
                {localize(section.category.name, language)}
              </Text>
              <DishTree
                dishes={section.dishes}
                onSelect={(id) => router.push({ pathname: '/dish/[id]', params: { id } })}
              />
            </View>
          ))}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 14, paddingBottom: 120 },
  section: { gap: 10, marginTop: 8 },
  heading: { fontSize: 20, fontWeight: '700' },
});
