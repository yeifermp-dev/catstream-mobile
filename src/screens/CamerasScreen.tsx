import { useCallback, useMemo } from 'react';
import { Platform, RefreshControl, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { getApi } from '../api/client';
import { getConfiguredApiBaseUrl, readPageOrigin } from '../config/apiBase';
import { formatCameraKind, formatWhen } from '../api/format';
import type { Api, Camera, HealthResponse } from '../api/types';
import { resolveVideoUrl, VideoUrlError } from '../api/url';
import { CameraPlayer } from '../components/CameraPlayer';
import { Screen } from '../components/Screen';
import { StatusBadge } from '../components/StatusBadge';
import { colors, space } from '../theme';
import { ResourceBody } from './ResourceBody';
import { useResource } from './useResource';

type CamerasPayload = {
  health: HealthResponse;
  cameras: Camera[];
};

export function CamerasScreen({ api }: { api?: Api }) {
  const client = useMemo(() => api ?? getApi(), [api]);
  const load = useCallback(async (): Promise<CamerasPayload> => {
    const [health, cameras] = await Promise.all([client.getHealth(), client.getCameras()]);
    return { health, cameras };
  }, [client]);
  const resource = useResource(load);
  const { width } = useWindowDimensions();
  const sideBySide = width >= 760;

  return (
    <Screen title="Cameras" subtitle="Live views">
      <ResourceBody
        data={resource.data}
        error={resource.error}
        loading={resource.loading}
        onRetry={resource.refresh}
      >
        <ScrollView
          testID="cameras-scroll"
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl
              refreshing={resource.refreshing}
              onRefresh={resource.refresh}
              tintColor={colors.text}
              colors={[colors.food]}
            />
          }
        >
          {resource.data ? (
            <>
              <Text style={styles.health}>{healthLabel(resource.data.health)}</Text>
              <View style={[styles.grid, sideBySide && styles.gridWide]}>
                {resource.data.cameras.map((camera) => (
                  <CameraCard key={camera.id} camera={camera} wide={sideBySide} />
                ))}
              </View>
              {resource.data.cameras.length === 0 ? (
                <Text style={styles.empty}>No cameras reported.</Text>
              ) : null}
            </>
          ) : null}
        </ScrollView>
      </ResourceBody>
    </Screen>
  );
}

function cameraAccent(kind: string): string {
  if (kind === 'food') return colors.food;
  if (kind === 'water') return colors.water;
  if (kind === 'room') return colors.room;
  return colors.muted;
}

function healthLabel(health: HealthResponse): string {
  if (health.status === 'ok' && health.database === 'ok') return 'Connected';
  if (health.database === 'error') return 'Degraded · database error';
  return 'Degraded';
}

function CameraCard({ camera, wide }: { camera: Camera; wide: boolean }) {
  const stream = streamFor(camera);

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

function streamFor(camera: Camera): { uri: string | null; error: string | null } {
  try {
    return {
      uri: resolveVideoUrl(getConfiguredApiBaseUrl(), camera.hlsUrl, {
        platform: Platform.OS,
        pageOrigin: readPageOrigin(),
      }),
      error: null,
    };
  } catch (err) {
    const message = err instanceof VideoUrlError ? err.message : 'Invalid stream URL';
    return { uri: null, error: message };
  }
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: space.screen,
    paddingBottom: 28,
    gap: 12,
  },
  health: {
    color: colors.muted,
    fontSize: 13,
  },
  grid: {
    gap: 12,
  },
  gridWide: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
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
  empty: {
    color: colors.muted,
    fontSize: 15,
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
