import { Platform, StyleSheet, Text, View } from 'react-native';

import { readPageOrigin } from '../../config/apiBase';
import { formatCameraKind, formatWhen } from '../../api/format';
import type { Camera } from '../../api/types';
import { CameraPlayer } from '../../components/CameraPlayer';
import { StatusBadge } from '../../components/StatusBadge';
import { colors, space } from '../../theme';
import { cameraAccent } from './cameraDisplay';
import { streamFor } from './cameraStream';

export function CameraCard({ camera, wide }: { camera: Camera; wide: boolean }) {
  const stream = streamFor(camera, { platform: Platform.OS, pageOrigin: readPageOrigin() });

  return (
    <View style={[styles.card, wide && styles.cardWide]}>
      <View style={[styles.accent, { backgroundColor: cameraAccent(camera.kind) }]} />
      <View style={styles.cardBody}>
        <View style={styles.titleRow}>
          <View style={styles.titleCopy}>
            <Text style={styles.kind}>{formatCameraKind(camera.kind)}</Text>
            <Text style={styles.name}>{camera.name}</Text>
          </View>
          <StatusBadge status={camera.status} />
        </View>
        <Text style={styles.seen}>
          {camera.lastSeenAt ? `Last seen ${formatWhen(camera.lastSeenAt)}` : 'No recent heartbeat'}
        </Text>
        {stream.uri ? (
          <CameraPlayer key={stream.uri} uri={stream.uri} label={`${camera.name} stream`} />
        ) : (
          <View style={styles.frame}>
            <Text style={styles.frameText}>{stream.error}</Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    flexDirection: 'row',
    overflow: 'hidden',
  },
  cardWide: {
    flex: 1,
  },
  accent: {
    width: 4,
  },
  cardBody: {
    flex: 1,
    padding: space.card,
    gap: 10,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  titleCopy: {
    flex: 1,
  },
  kind: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  name: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '700',
  },
  seen: {
    color: colors.muted,
    fontSize: 13,
  },
  frame: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: 12,
    backgroundColor: '#000',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
  },
  frameText: {
    color: colors.text,
    textAlign: 'center',
    fontSize: 14,
  },
});
