import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import Head from 'expo-router/head';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppFrame } from '@/components/AppFrame';
import { PrimaryButton } from '@/components/Button';
import { ToastHost } from '@/components/ToastHost';
import { describeOpenError } from '@/db/openError';
import { canTakeOver, listenForTakeover, requestTakeover } from '@/db/tabHandover';
import { useDatabaseReady } from '@/db/useDatabaseReady';
import { useRecurringOnForeground } from '@/hooks/useRecurringOnForeground';
import { useI18n } from '@expense-tracker/core/i18n';
import { fontAssets } from '@/theme/fonts';
import { colors, space, type } from '@expense-tracker/core/theme/tokens';

SplashScreen.preventAutoHideAsync();

// A deep link (F14 widgets: /add, /scan?quick=1) that cold-starts the app opens over the tabs, so
// closing the sheet or the camera lands on Home instead of an empty screen.
export const unstable_settings = { anchor: '(tabs)' };

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(fontAssets);
  const database = useDatabaseReady();
  const ready = (fontsLoaded || fontError != null) && (database.ready || database.error != null);

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  return (
    <>
      {/* Web tab title; ignored on native. */}
      <Head>
        <title>Expense Tracker</title>
      </Head>
      {!ready ? null : database.error ? <OpenError error={database.error} /> : <App />}
    </>
  );
}

/** The database didn't open. When another tab has it (web), "Use here" moves it to this tab. */
function OpenError({ error }: { error: Error }) {
  const { t, language } = useI18n();
  const [moving, setMoving] = useState(false);
  const text = describeOpenError(
    error,
    (globalThis as { crossOriginIsolated?: boolean }).crossOriginIsolated,
    language,
  );
  return (
    <View style={styles.error}>
      <Text style={styles.errorTitle}>{text.title}</Text>
      <Text style={styles.errorText}>{text.message}</Text>
      {text.otherTab && canTakeOver ? (
        <View style={styles.errorAction}>
          <PrimaryButton
            label={moving ? t('shell.movingHere') : t('shell.useHere')}
            disabled={moving}
            onPress={() => {
              setMoving(true);
              requestTakeover();
            }}
          />
        </View>
      ) : null}
    </View>
  );
}

function App() {
  useRecurringOnForeground();
  // Another tab may ask for the database ("Use here"); this tab then lets it go.
  useEffect(() => listenForTakeover(), []);
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <SafeAreaProvider>
        <AppFrame>
          <StatusBar style="dark" />
          <Stack
            screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}
          >
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="recurring/index" />
            <Stack.Screen name="categories/index" />
            <Stack.Screen name="trips/index" />
            <Stack.Screen name="trips/[id]" />
            <Stack.Screen
              name="trips/edit"
              options={{
                presentation: 'transparentModal',
                animation: 'fade',
                contentStyle: { backgroundColor: 'transparent' },
              }}
            />
            <Stack.Screen
              name="categories/edit"
              options={{
                presentation: 'transparentModal',
                animation: 'fade',
                contentStyle: { backgroundColor: 'transparent' },
              }}
            />
            <Stack.Screen
              name="recurring/pending"
              options={{
                presentation: 'transparentModal',
                animation: 'fade',
                contentStyle: { backgroundColor: 'transparent' },
              }}
            />
            <Stack.Screen
              name="recurring/edit"
              options={{
                presentation: 'transparentModal',
                animation: 'fade',
                contentStyle: { backgroundColor: 'transparent' },
              }}
            />
            <Stack.Screen
              name="budget"
              options={{
                presentation: 'transparentModal',
                animation: 'fade',
                contentStyle: { backgroundColor: 'transparent' },
              }}
            />
            <Stack.Screen
              name="export"
              options={{
                presentation: 'transparentModal',
                animation: 'fade',
                contentStyle: { backgroundColor: 'transparent' },
              }}
            />
            <Stack.Screen
              name="add"
              options={{
                presentation: 'transparentModal',
                animation: 'fade',
                contentStyle: { backgroundColor: 'transparent' },
              }}
            />
            <Stack.Screen
              name="support"
              options={{
                presentation: 'transparentModal',
                animation: 'fade',
                contentStyle: { backgroundColor: 'transparent' },
              }}
            />
            <Stack.Screen
              name="scan"
              options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom' }}
            />
          </Stack>
          <ToastHost />
        </AppFrame>
      </SafeAreaProvider>
    </View>
  );
}

const styles = StyleSheet.create({
  error: { flex: 1, justifyContent: 'center', padding: space.screenX, backgroundColor: colors.bg },
  errorTitle: { ...type.sheetTitle, color: colors.text },
  errorText: { ...type.meta, color: colors.textSecondary, marginTop: space.sm },
  errorAction: { marginTop: space.xl },
});
