import { Platform, StyleSheet, Switch, Text, View } from 'react-native';

import { EntraAccountCard } from '../../auth/EntraAccountCard';
import { Screen } from '../../components/Screen';
import { WebNotificationsCard } from '../../notifications/WebNotificationsCard';
import { colors, space } from '../../theme';
import { useNativePushToggle } from './useNativePushToggle';

export function SettingsScreen() {
  const notifications = useNativePushToggle();

  return (
    <Screen title="Settings" subtitle="Sign-in and notifications">
      <View style={styles.content}>
        {Platform.OS === 'web' ? (
          <>
            <EntraAccountCard />
            <WebNotificationsCard />
          </>
        ) : (
          <View style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.cardTitle}>Notifications</Text>
              <Switch
                accessibilityLabel="Notifications"
                disabled={notifications.busy}
                value={notifications.enabled}
                onValueChange={(value) => void notifications.onToggle(value)}
                trackColor={{ false: colors.line, true: colors.food }}
                thumbColor={colors.text}
              />
            </View>
            <Text style={styles.body}>
              Alerts for bowl events. Requires a development or store build on a physical device.
            </Text>
          </View>
        )}
        {notifications.message ? <Text style={styles.error}>{notifications.message}</Text> : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: space.screen,
    gap: 12,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    gap: 10,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  cardTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
  },
  body: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
  },
  error: {
    color: colors.danger,
    fontSize: 14,
  },
});
