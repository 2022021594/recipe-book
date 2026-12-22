import { router } from 'expo-router';
import { StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useColors } from '@/components/theme';
import { Button } from '@/components/ui';
import { COUNTRIES, type CountryId } from '@/content/schema';
import { useStore } from '@/state/context';

export default function CountryScreen() {
  const colors = useColors();
  const { store, t } = useStore();

  const choose = async (country: CountryId) => {
    await store.setCountry(country);
    if (store.getState().country === country) router.replace('/');
  };

  return (
    <SafeAreaView style={styles.screen}>
      <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
        {t('chooseCountry')}
      </Text>
      <Text style={[styles.hint, { color: colors.muted }]}>{t('chooseCountryHint')}</Text>
      {COUNTRIES.map((country) => (
        <Button key={country} label={t(`country.${country}`)} onPress={() => choose(country)} />
      ))}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, justifyContent: 'center', padding: 24, gap: 14 },
  title: { fontSize: 26, fontWeight: '700', textAlign: 'center' },
  hint: { textAlign: 'center', marginBottom: 12 },
});
