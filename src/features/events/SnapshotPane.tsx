import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import type { EventRecord } from '../../api/types';
import { colors } from '../../theme';
import type { SnapshotState } from './useEventDetail';

export function SnapshotPane({
  event,
  snapshot,
  onRetry,
  onDisplayError,
}: {
  event: EventRecord;
  snapshot: SnapshotState;
  onRetry: () => void;
  onDisplayError: (message: string) => void;
}) {
  if (!event.hasSnapshot) {
    return (
      <View testID="event-snapshot-missing" style={styles.snapshotFallback}>
        <Text style={styles.snapshotFallbackText}>No snapshot for this event.</Text>
      </View>
    );
  }
  if (snapshot.status === 'error') {
    return (
      <View testID="event-snapshot-error" style={styles.snapshotFallback}>
        <Text style={styles.error}>{snapshot.message}</Text>
        <Pressable accessibilityRole="button" onPress={onRetry} style={styles.retry}>
          <Text style={styles.retryText}>Retry snapshot</Text>
        </Pressable>
      </View>
    );
  }
  if (snapshot.status !== 'ready') {
    return (
      <View testID="event-snapshot-loading" style={styles.snapshotFallback}>
        <Text style={styles.snapshotFallbackText}>Loading snapshot…</Text>
      </View>
    );
  }
  return (
    <Image
      testID="event-snapshot"
      accessibilityLabel="Predicted frame"
      source={{ uri: snapshot.uri }}
      style={styles.snapshot}
      resizeMode="contain"
      onError={() => onDisplayError('Snapshot could not be displayed.')}
    />
  );
}

const styles = StyleSheet.create({
  snapshot: {
    width: '100%',
    aspectRatio: 16 / 9,
    backgroundColor: '#000',
    borderRadius: 12,
  },
  snapshotFallback: {
    width: '100%',
    minHeight: 140,
    borderRadius: 12,
    backgroundColor: colors.surface,
    alignItems: 'flex-start',
    justifyContent: 'center',
    padding: 16,
    gap: 10,
  },
  snapshotFallbackText: {
    color: colors.muted,
    fontSize: 15,
  },
  error: {
    color: colors.danger,
    fontSize: 15,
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
});
