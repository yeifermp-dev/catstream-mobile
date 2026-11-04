import { StyleSheet, Text, View } from 'react-native';

import type { CameraStatus } from '../api/types';
import { colors } from '../theme';

const COPY: Record<CameraStatus, { label: string; color: string }> = {
  online: { label: 'Online', color: colors.online },
  offline: { label: 'Offline', color: colors.offline },
  unknown: { label: 'Unknown', color: colors.unknown },
};

export function StatusBadge({ status }: { status: CameraStatus }) {
  const item = COPY[status] ?? COPY.unknown;
  return (
    <View style={styles.row} accessibilityLabel={`Status ${item.label}`}>
      <View style={[styles.dot, { backgroundColor: item.color }]} />
      <Text style={[styles.label, { color: item.color }]}>{item.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
  },
});
