import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '../theme';
import { currentEntraAccount, entraEnabled, signOutFromEntra } from './entra';

/** Shown in Settings after web Entra sign-in. Renders nothing when Entra is off. */
export function EntraAccountCard() {
  const [account, setAccount] = useState(() => (entraEnabled() ? currentEntraAccount() : null));
  const [message, setMessage] = useState<string | null>(null);
  if (!entraEnabled() || !account) return null;

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Signed in</Text>
      <Text testID="entra-account" style={styles.body}>
        {account.username}
      </Text>
      {message ? <Text style={styles.error}>{message}</Text> : null}
      <Pressable
        testID="entra-sign-out"
        accessibilityRole="button"
        onPress={() => {
          setMessage(null);
          void signOutFromEntra()
            .then(() => setAccount(null))
            .catch((error: unknown) => {
              setMessage(error instanceof Error ? error.message : 'Sign-out failed');
            });
        }}
        style={styles.button}
      >
        <Text style={styles.buttonText}>Sign out</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    gap: 10,
  },
  title: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
  },
  body: {
    color: colors.muted,
    fontSize: 14,
  },
  error: {
    color: colors.danger,
    fontSize: 14,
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
});
