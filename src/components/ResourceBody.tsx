import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, space } from '../theme';

export function ResourceBody<T>({
  data,
  error,
  loading,
  onRetry,
  children,
}: {
  data: T | null;
  error: string | null;
  loading: boolean;
  onRetry: () => void;
  children: ReactNode;
}) {
  if (data == null && loading) {
    return <Text style={styles.message}>Loading…</Text>;
  }

  if (data == null && error) {
    return (
      <View style={styles.errorBlock}>
        <Text style={styles.errorText}>{error}</Text>
        {__DEV__ ? (
          <Text style={styles.hint}>
            Sample data is available with EXPO_PUBLIC_USE_FIXTURES=true.
          </Text>
        ) : null}
        <Pressable accessibilityRole="button" onPress={onRetry} style={styles.retry}>
          <Text style={styles.retryText}>Retry</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.fill}>
      {error ? <Text style={styles.banner}>{error}</Text> : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  message: {
    color: colors.muted,
    paddingHorizontal: space.screen,
    paddingTop: 12,
    fontSize: 15,
  },
  errorBlock: {
    paddingHorizontal: space.screen,
    gap: 10,
  },
  errorText: {
    color: colors.danger,
    fontSize: 15,
  },
  hint: {
    color: colors.muted,
    fontSize: 13,
  },
  retry: {
    alignSelf: 'flex-start',
    backgroundColor: colors.surfaceRaised,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  retryText: {
    color: colors.text,
    fontWeight: '600',
  },
  banner: {
    color: colors.danger,
    paddingHorizontal: space.screen,
    paddingBottom: 8,
    fontSize: 13,
  },
});
