import { useCallback, useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { currentAccessSession } from '../api/auth';
import { signInOnDevice, signOutOnDevice } from '../api/accessBrowser';
import { loadStoredAccessSession } from '../api/accessStore';
import { getApi } from '../api/client';
import type { PushPlatform } from '../api/types';
import { EntraAccountCard } from '../auth/EntraAccountCard';
import { Screen } from '../components/Screen';
import { acquireDevicePushToken } from '../notifications/devicePush';
import { readPushPreference, writePushPreference } from '../notifications/preference';
import { syncPushRegistration } from '../notifications/push';
import { WebNotificationsCard } from '../notifications/WebNotificationsCard';
import { colors, space } from '../theme';

export function SettingsScreen() {
  const [signedIn, setSignedIn] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    void loadStoredAccessSession().then(() => {
      setSignedIn(currentAccessSession() != null);
    });
    void readPushPreference().then((preference) => {
      setEnabled(preference.enabled);
    });
  }, []);

  const onSignIn = useCallback(async () => {
    setBusy(true);
    setMessage(null);
    try {
      await signInOnDevice();
      setSignedIn(true);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Sign-in failed');
    } finally {
      setBusy(false);
    }
  }, []);

  const onSignOut = useCallback(async () => {
    setBusy(true);
    setMessage(null);
    try {
      if (enabled) {
        const preference = await readPushPreference();
        await syncPushRegistration({
          enabled: false,
          previousToken: preference.token,
          nextToken: null,
          platform: nativePlatform(),
          api: getApi(),
        });
        await writePushPreference(false, null);
        setEnabled(false);
      }
      await signOutOnDevice();
      setSignedIn(false);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Sign-out failed');
    } finally {
      setBusy(false);
    }
  }, [enabled]);

  const onToggle = useCallback(
    async (next: boolean) => {
      setBusy(true);
      setMessage(null);
      try {
        const preference = await readPushPreference();
        if (!next) {
          await syncPushRegistration({
            enabled: false,
            previousToken: preference.token,
            nextToken: null,
            platform: nativePlatform(),
            api: getApi(),
          });
          await writePushPreference(false, null);
          setEnabled(false);
          return;
        }
        const token = await acquireDevicePushToken();
        const registered = await syncPushRegistration({
          enabled: true,
          previousToken: preference.token,
          nextToken: token,
          platform: nativePlatform(),
          api: getApi(),
        });
        await writePushPreference(true, registered);
        setEnabled(true);
      } catch (error) {
        setMessage(error instanceof Error ? error.message : 'Could not update notifications');
      } finally {
        setBusy(false);
      }
    },
    [],
  );

  return (
    <Screen title="Settings" subtitle="Sign-in and notifications">
      <View style={styles.content}>
        {Platform.OS === 'web' ? (
          <>
            <EntraAccountCard />
            <WebNotificationsCard />
          </>
        ) : (
          <>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>{signedIn ? 'Signed in' : 'Not signed in'}</Text>
              <Text style={styles.body}>
                Device builds sign in through Cloudflare Access. The access token stays in secure
                storage on this device.
              </Text>
              <Pressable
                accessibilityRole="button"
                disabled={busy}
                onPress={() => void (signedIn ? onSignOut() : onSignIn())}
                style={styles.button}
              >
                <Text style={styles.buttonText}>{signedIn ? 'Sign out' : 'Sign in'}</Text>
              </Pressable>
            </View>
            <View style={styles.card}>
              <View style={styles.row}>
                <Text style={styles.cardTitle}>Notifications</Text>
                <Switch
                  accessibilityLabel="Notifications"
                  disabled={busy || !signedIn}
                  value={enabled}
                  onValueChange={(value) => void onToggle(value)}
                  trackColor={{ false: colors.line, true: colors.food }}
                  thumbColor={colors.text}
                />
              </View>
              <Text style={styles.body}>
                {signedIn
                  ? 'Alerts for bowl events. Requires a development or store build on a physical device.'
                  : 'Sign in before enabling notifications.'}
              </Text>
            </View>
          </>
        )}
        {message ? <Text style={styles.error}>{message}</Text> : null}
      </View>
    </Screen>
  );
}

function nativePlatform(): PushPlatform {
  return Platform.OS === 'ios' ? 'ios' : 'android';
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
  button: {
    alignSelf: 'flex-start',
    backgroundColor: colors.surfaceRaised,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  buttonText: {
    color: colors.text,
    fontWeight: '600',
  },
  error: {
    color: colors.danger,
    fontSize: 14,
  },
});
