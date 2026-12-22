import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { openDatabaseAsync } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, useColorScheme, View } from 'react-native';

import { useColors } from '@/components/theme';
import { UndoBanner } from '@/components/undo-banner';
import { dishes } from '@/content';
import { getTranslator, resolveLanguage } from '@/i18n';
import { StoreProvider, useStore } from '@/state/context';
import { createStore, type Store } from '@/state/store';

export default function RootLayout() {
  const colors = useColors();
  const scheme = useColorScheme();
  const [store, setStore] = useState<Store | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    openDatabaseAsync('cooking.db')
      .then((db) => createStore(db, dishes))
      .then(setStore)
      .catch((error) => {
        console.error(error);
        setFailed(true);
      });
  }, []);

  if (!store) {
    const t = getTranslator(resolveLanguage(null));
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        {failed ? (
          <Text style={{ color: colors.text }}>{t('loadFailed')}</Text>
        ) : (
          <ActivityIndicator accessibilityLabel={t('loading')} />
        )}
      </View>
    );
  }

  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  return (
    <ThemeProvider
      value={{
        ...base,
        colors: {
          ...base.colors,
          primary: colors.primary,
          background: colors.background,
          card: colors.background,
          text: colors.text,
          border: colors.border,
        },
      }}>
      <StoreProvider store={store}>
        <Screens />
        <UndoBanner />
        <StatusBar style="auto" />
      </StoreProvider>
    </ThemeProvider>
  );
}

function Screens() {
  const { t } = useStore();
  return (
    <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal' }}>
      <Stack.Screen name="index" options={{ title: t('appName') }} />
      <Stack.Screen name="country" options={{ headerShown: false }} />
      <Stack.Screen name="dish/[id]" options={{ title: t('dish') }} />
      <Stack.Screen name="settings" options={{ title: t('settings') }} />
    </Stack>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
});
