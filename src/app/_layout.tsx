import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import Head from 'expo-router/head';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppFrame } from '@/components/AppFrame';
import { ToastHost } from '@/components/ToastHost';
import { useDatabaseReady } from '@/db/useDatabaseReady';
import { useRecurringOnForeground } from '@/hooks/useRecurringOnForeground';
import { fontAssets } from '@/theme/fonts';
import { colors, space, type } from '@/theme/tokens';
import { describeOpenError } from '@/db/openError';

SplashScreen.preventAutoHideAsync();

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
      {!ready ? null : database.error ? (
        <View style={styles.error}>
          <Text style={styles.errorTitle}>{errorText(database.error).title}</Text>
          <Text style={styles.errorText}>{errorText(database.error).message}</Text>
        </View>
      ) : (
        <App />
      )}
    </>
  );
}

const errorText = (error: Error) =>
  describeOpenError(error, (globalThis as { crossOriginIsolated?: boolean }).crossOriginIsolated);

function App() {
  useRecurringOnForeground();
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
});
