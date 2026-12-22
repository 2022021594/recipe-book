import Constants from 'expo-constants';
import { Alert, ScrollView, StyleSheet, Text } from 'react-native';

import { useColors } from '@/components/theme';
import { Button, Segmented } from '@/components/ui';
import { useStore } from '@/state/context';
import type { Language } from '@/state/store';

export default function SettingsScreen() {
  const colors = useColors();
  const { store, state, t } = useStore();
  const heading = [styles.heading, { color: colors.text }];

  const confirmReset = () =>
    Alert.alert(t('resetTitle'), t('resetMessage'), [
      { text: t('cancel'), style: 'cancel' },
      { text: t('resetConfirm'), style: 'destructive', onPress: () => store.reset() },
    ]);

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text accessibilityRole="header" style={heading}>{t('language')}</Text>
      <Segmented<Language | 'system'>
        options={[
          { value: 'system', label: t('language.system') },
          { value: 'ko', label: '한국어' },
          { value: 'ja', label: '日本語' },
        ]}
        value={state.language ?? 'system'}
        onChange={(value) => store.setLanguage(value === 'system' ? null : value)}
      />
      <Text accessibilityRole="header" style={heading}>{t('safety')}</Text>
      <Text style={[styles.body, { color: colors.text }]}>{t('safetyBody')}</Text>
      <Button variant="secondary" label={t('reset')} onPress={confirmReset} />
      <Text style={{ color: colors.muted }}>
        {t('version', { version: Constants.expoConfig?.version ?? '' })}
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 14 },
  heading: { fontSize: 18, fontWeight: '700' },
  body: { fontSize: 16, lineHeight: 24 },
});
