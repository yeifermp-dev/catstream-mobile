import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ApiError, getApi } from '../api/client';
import type { WebPushPublicKey, WebPushSubscription } from '../api/types';
import { colors } from '../theme';
import {
  currentWebPushEnvironment,
  disableWebPush,
  enableWebPush,
  type WebPushBrowser,
  type WebPushEnvironment,
} from './webPush';
import { createWebPushBrowser } from './webPushBrowser';

const HOME_SCREEN_HINT =
  'Add Catstream to your Home Screen to turn on notifications. In Safari, tap Share, then Add to Home Screen, and open the app from the Home Screen.';

export function WebNotificationsCard({
  api = getApi(),
  environment = currentWebPushEnvironment(),
  browser,
}: {
  api?: {
    getWebPushPublicKey(): Promise<WebPushPublicKey>;
    registerWebPushSubscription(body: WebPushSubscription): Promise<void>;
    deleteWebPushSubscription(endpoint: string): Promise<void>;
  };
  environment?: WebPushEnvironment;
  browser?: WebPushBrowser;
}) {
  const actions = useMemo(() => browser ?? createWebPushBrowser(api), [api, browser]);
  const [subscribed, setSubscribed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!environment.supported) return;
    let cancelled = false;
    void actions
      .readSubscribed()
      .then((value) => {
        if (!cancelled) setSubscribed(value);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [actions, environment.supported]);

  const onEnable = () => {
    const pending = enableWebPush(actions);
    setBusy(true);
    setMessage(null);
    void pending
      .then(() => setSubscribed(true))
      .catch((error: unknown) => setMessage(messageFrom(error)))
      .finally(() => setBusy(false));
  };

  const onDisable = () => {
    setBusy(true);
    setMessage(null);
    void disableWebPush(actions)
      .then(() => setSubscribed(false))
      .catch((error: unknown) => setMessage(messageFrom(error)))
      .finally(() => setBusy(false));
  };

  const label = subscribed ? 'Disable notifications' : 'Enable notifications';

  return (
    <View style={styles.content}>
      <Text style={styles.body}>This site uses the browser session.</Text>
      {environment.showHomeScreenHint ? <Text style={styles.body}>{HOME_SCREEN_HINT}</Text> : null}
      {environment.supported ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Notifications</Text>
          <Text style={styles.body}>
            {subscribed
              ? 'Notifications are on for this browser.'
              : 'Alerts for bowl events in this browser.'}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityState={{ disabled: busy }}
            disabled={busy}
            onPress={subscribed ? onDisable : onEnable}
            style={styles.button}
          >
            <Text style={styles.buttonText}>{label}</Text>
          </Pressable>
        </View>
      ) : environment.showHomeScreenHint ? null : (
        <Text style={styles.body}>Push notifications are not available in this browser.</Text>
      )}
      {message ? <Text style={styles.error}>{message}</Text> : null}
    </View>
  );
}

function messageFrom(error: unknown): string {
  if (error instanceof ApiError) return `Web push request failed (${error.status})`;
  if (error instanceof Error && error.message) return error.message;
  return 'Could not update notifications';
}

const styles = StyleSheet.create({
  content: {
    gap: 12,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    gap: 10,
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
