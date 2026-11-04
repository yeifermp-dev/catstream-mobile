import { useCallback, useMemo } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { getApi } from '../api/client';
import { formatActivity, formatConfidence, formatWhen } from '../api/format';
import type { Activity, Api, Camera, EventRecord } from '../api/types';
import { Screen } from '../components/Screen';
import { colors, space } from '../theme';
import { ResourceBody } from './ResourceBody';
import { useResource } from './useResource';

const ACTIVITY_COLOR: Record<Activity, string> = {
  eating: colors.food,
  drinking: colors.water,
  present: colors.present,
  human: colors.danger,
  empty: colors.offline,
};

type EventsPayload = {
  events: EventRecord[];
  cameras: Camera[];
};

export function EventsScreen({
  api,
  focus,
}: {
  api?: Api;
  focus?: { eventId?: string; cameraId?: string };
}) {
  const client = useMemo(() => api ?? getApi(), [api]);
  const load = useCallback(async (): Promise<EventsPayload> => {
    const [events, cameras] = await Promise.all([
      client.getEvents({ limit: 50 }),
      client.getCameras(),
    ]);
    return { events, cameras };
  }, [client]);
  const resource = useResource(load);

  return (
    <Screen title="Events" subtitle="Latest visits">
      <ResourceBody
        data={resource.data}
        error={resource.error}
        loading={resource.loading}
        onRetry={resource.refresh}
      >
        {focus?.eventId ? (
          <Text style={styles.focus}>Notification {focus.eventId}</Text>
        ) : null}
        <FlatList
          testID="events-list"
          style={styles.list}
          data={resource.data?.events ?? []}
          keyExtractor={(item) => item.id}
          refreshControl={
            <RefreshControl
              refreshing={resource.refreshing}
              onRefresh={resource.refresh}
              tintColor={colors.text}
              colors={[colors.food]}
            />
          }
          contentContainerStyle={styles.content}
          ListEmptyComponent={<Text style={styles.empty}>No events yet.</Text>}
          renderItem={({ item }) => (
            <EventRow event={item} cameras={resource.data?.cameras ?? []} />
          )}
        />
      </ResourceBody>
    </Screen>
  );
}

function EventRow({ event, cameras }: { event: EventRecord; cameras: Camera[] }) {
  const camera = cameras.find((item) => item.id === event.cameraId);
  const color = ACTIVITY_COLOR[event.activity] ?? colors.muted;

  return (
    <View style={styles.row}>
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
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: space.screen,
    paddingBottom: 28,
    gap: 8,
    flexGrow: 1,
  },
  focus: {
    color: colors.muted,
    fontSize: 13,
    paddingHorizontal: space.screen,
    paddingBottom: 8,
  },
  list: {
    flex: 1,
  },
  empty: {
    color: colors.muted,
    fontSize: 15,
  },
  row: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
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
