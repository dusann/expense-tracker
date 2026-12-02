import { Tabs } from 'expo-router/js-tabs';
import { StyleSheet, View } from 'react-native';

import { ScanButton } from '@/components/ScanButton';
import { TabBar } from '@/components/TabBar';
import { useI18n } from '@expense-tracker/core/i18n';

export default function TabsLayout() {
  const { t } = useI18n();
  return (
    <View style={styles.root}>
      <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <TabBar {...props} />}>
        <Tabs.Screen name="index" options={{ title: t('shell.home') }} />
        <Tabs.Screen name="dashboard" options={{ title: t('shell.dashboard') }} />
        <Tabs.Screen name="entries" options={{ title: t('shell.entries') }} />
        <Tabs.Screen name="settings" options={{ title: t('shell.settings') }} />
      </Tabs>
      <ScanButton />
    </View>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });
