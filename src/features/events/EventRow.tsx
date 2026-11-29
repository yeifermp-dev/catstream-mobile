import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatActivity, formatConfidence, formatWhen } from '../../api/format';
import type { Camera, EventRecord } from '../../api/types';
import { colors } from '../../theme';
import { activityColor } from './activityColor';

export function EventRow({
  event,
  cameras,
  disabled,
  onPress,
  onDelete,
}: {
  event: EventRecord;
  cameras: Camera[];
  disabled: boolean;
  onPress: () => void;
  onDelete: () => void;
}) {
  const camera = cameras.find((item) => item.id === event.cameraId);
  const color = activityColor(event.activity);

  return (
    <View style={styles.row}>
      <Pressable
        testID={`event-row-${event.id}`}
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => [styles.rowMain, pressed ? styles.rowPressed : null]}
      >
        <View style={styles.timeCol}>
          <Text style={styles.time}>{formatWhen(event.startedAt)}</Text>
          <Text style={styles.camera}>{camera?.name ?? event.cameraId}</Text>
        </View>
        <View style={styles.main}>
          <View style={[styles.pill, { borderColor: color }]}>
            <Text style={[styles.pillText, { color }]}>{formatActivity(event.activity)}</Text>
          </View>
          <Text style={styles.cat}>{event.cat ?? 'No cat'}</Text>
        </View>
        <Text style={styles.confidence}>{formatConfidence(event.confidence)}</Text>
      </Pressable>
      <Pressable
        testID={`delete-event-${event.id}`}
        accessibilityRole="button"
        accessibilityLabel="Delete event"
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onDelete}
        style={[styles.trash, disabled ? styles.trashDisabled : null]}
      >
        <Text style={styles.trashIcon}>⌫</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    paddingLeft: 14,
    paddingRight: 8,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  rowMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 4,
  },
  rowPressed: {
    opacity: 0.7,
  },
  trash: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trashDisabled: {
    opacity: 0.4,
  },
  trashIcon: {
    color: colors.danger,
    fontSize: 18,
    fontWeight: '700',
  },
  timeCol: {
    width: 108,
  },
  time: {
    color: colors.text,
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  camera: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 2,
  },
  main: {
    flex: 1,
    gap: 6,
  },
  pill: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  pillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  cat: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '600',
  },
  confidence: {
    color: colors.muted,
    fontSize: 14,
    fontVariant: ['tabular-nums'],
    minWidth: 40,
    textAlign: 'right',
  },
});
