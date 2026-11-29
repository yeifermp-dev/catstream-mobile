import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Screen } from '../components/Screen';
import { errorMessage } from '../lib/errorMessage';
import { colors, space } from '../theme';
import { warnIncompleteEntra } from '../config/entra';
import { currentEntraAccount, entraEnabled, entraMissingKeys, prepareEntra, signInWithEntra } from './entra';
import type { EntraAccount } from './entraTypes';

type Phase =
  | { status: 'ready' }
  | { status: 'loading' }
  | { status: 'signed-out' }
  | { status: 'error'; message: string };

export function EntraGate({
  children,
  active = entraEnabled(),
  missing = entraMissingKeys(),
  prepare = prepareEntra,
  signIn = signInWithEntra,
  account = currentEntraAccount,
}: {
  children: ReactNode;
  /** Tests pass this. Production follows the platform Entra module. */
  active?: boolean;
  missing?: readonly string[];
  prepare?: () => Promise<EntraAccount | null>;
  signIn?: () => Promise<void>;
  account?: () => EntraAccount | null;
}) {
  const [phase, setPhase] = useState<Phase>(active ? { status: 'loading' } : { status: 'ready' });
  const missingKey = missing.join(',');

  useEffect(() => {
    if (!missingKey) return;
    warnIncompleteEntra(missingKey.split(','));
  }, [missingKey]);

  const load = useCallback(() => {
    void Promise.resolve()
      .then(() => prepare())
      .then((signedIn) => {
        setPhase(signedIn || account() ? { status: 'ready' } : { status: 'signed-out' });
      })
      .catch((error: unknown) => {
        setPhase({
          status: 'error',
          message: errorMessage(error, 'Sign-in could not start.'),
        });
      });
  }, [account, prepare]);

  useEffect(() => {
    if (!active || missing.length > 0) return;
    load();
  }, [active, load, missing.length]);

  if (missing.length > 0) {
    return (
      <Screen title="Sign in" subtitle="Microsoft Entra">
        <Text testID="entra-config-missing" style={styles.error}>
          Entra sign-in is incomplete. Missing {missing.join(', ')}.
        </Text>
      </Screen>
    );
  }

  if (!active || phase.status === 'ready') return children;

  if (phase.status === 'loading') {
    return (
      <Screen title="Catstream" subtitle="Checking sign-in">
        <Text style={styles.message}>Loading…</Text>
      </Screen>
    );
  }

  return (
    <Screen title="Sign in" subtitle="Microsoft Entra">
      <View style={styles.body}>
        {phase.status === 'error' ? <Text style={styles.error}>{phase.message}</Text> : null}
        <Text style={styles.message}>Sign in to view cameras and events.</Text>
        <Pressable
          testID="entra-sign-in"
          accessibilityRole="button"
          onPress={() => void signIn()}
          style={styles.button}
        >
          <Text style={styles.buttonText}>Sign in</Text>
        </Pressable>
        {phase.status === 'error' ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setPhase({ status: 'loading' });
              load();
            }}
            style={styles.secondary}
          >
            <Text style={styles.secondaryText}>Retry</Text>
          </Pressable>
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {
    paddingHorizontal: space.screen,
    gap: 12,
  },
  message: {
    color: colors.muted,
    fontSize: 15,
  },
  error: {
    color: colors.danger,
    fontSize: 15,
  },
  button: {
    alignSelf: 'flex-start',
    backgroundColor: colors.food,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  secondary: {
    alignSelf: 'flex-start',
    backgroundColor: colors.surfaceRaised,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  buttonText: {
    color: colors.bg,
    fontWeight: '700',
  },
  secondaryText: {
    color: colors.text,
    fontWeight: '700',
  },
});
