import { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { isNotFound } from '../api/apiError';
import { getApi } from '../api/client';
import { formatActivity, formatConfidence, formatWhen } from '../api/format';
import type { Activity, Api, Camera, EventRecord } from '../api/types';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Screen } from '../components/Screen';
import { colors, space } from '../theme';
import { subscribeEventList } from './eventListSync';
import { ResourceBody } from './ResourceBody';
import { useResource } from './useResource';

const PAGE_SIZE = 50;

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

type HideState = {
  data: EventsPayload | null;
  ids: ReadonlySet<string>;
  cleared: boolean;
};

type PendingDelete = { kind: 'one'; id: string } | { kind: 'all' };

function messageFrom(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

function deleteAllMessage(count: number | null): string {
  if (count == null) return "Delete all events? This can't be undone.";
  return `Delete all ${count} events? This can't be undone.`;
}

export function EventsScreen({
  api,
  focus,
  onOpenEvent,
}: {
  api?: Api;
  focus?: { eventId?: string; cameraId?: string };
  onOpenEvent?: (eventId: string) => void;
}) {
  const client = useMemo(() => api ?? getApi(), [api]);
  const load = useCallback(async (): Promise<EventsPayload> => {
    const [events, cameras] = await Promise.all([
      client.getEvents({ limit: PAGE_SIZE }),
      client.getCameras(),
    ]);
    return { events, cameras };
  }, [client]);
  const resource = useResource(load);
  const [hide, setHide] = useState<HideState>({
    data: null,
    ids: new Set(),
    cleared: false,
  });
  const [pending, setPending] = useState<PendingDelete | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const refresh = resource.refresh;
  useEffect(() => subscribeEventList(refresh), [refresh]);

  const loaded = resource.data?.events ?? [];
  const hidden = hide.data === resource.data ? hide.ids : new Set<string>();
  const cleared = hide.data === resource.data && hide.cleared;
  const visible = cleared ? [] : loaded.filter((event) => !hidden.has(event.id));
  const knownCount = resource.data != null && loaded.length < PAGE_SIZE ? visible.length : null;
  const canDeleteAll = !busy && visible.length > 0;

  const hideEvent = useCallback(
    (id: string) => {
      const next = new Set(hide.data === resource.data ? hide.ids : []);
      next.add(id);
      setHide({ data: resource.data, ids: next, cleared });
    },
    [cleared, hide.data, hide.ids, resource.data],
  );

  const confirmDelete = useCallback(() => {
    if (!pending || busy) return;
    const current = pending;
    setBusy(true);
    setActionError(null);
    const request =
      current.kind === 'one'
        ? client.deleteEvent(current.id).then(() => {
            hideEvent(current.id);
          })
        : client.deleteAllEvents().then((result) => {
            setHide({ data: resource.data, ids: new Set(), cleared: true });
            setNotice(`Deleted ${result.deleted} events`);
          });
    void request
      .catch((error: unknown) => {
        if (current.kind === 'one' && isNotFound(error)) {
          hideEvent(current.id);
          return;
        }
        setActionError(messageFrom(error, 'Could not delete events.'));
      })
      .finally(() => {
        setBusy(false);
        setPending(null);
      });
  }, [busy, client, hideEvent, pending, resource.data]);

  return (
    <Screen title="Events" subtitle="Latest visits">
      <View style={styles.fill}>
        <ResourceBody
          data={resource.data}
          error={resource.error}
          loading={resource.loading}
          onRetry={resource.refresh}
        >
          {focus?.eventId ? (
            <Text style={styles.focus}>Notification {focus.eventId}</Text>
          ) : null}
          <View style={styles.toolbar}>
            {notice ? (
              <Text testID="delete-notice" style={styles.notice}>
                {notice}
              </Text>
            ) : null}
            {actionError ? (
              <Text testID="delete-error" style={styles.actionError}>
                {actionError}
              </Text>
            ) : null}
            <Pressable
              testID="delete-all-events"
              accessibilityRole="button"
              accessibilityState={{ disabled: !canDeleteAll }}
              disabled={!canDeleteAll}
              onPress={() => {
                setNotice(null);
                setPending({ kind: 'all' });
              }}
              style={[styles.deleteAll, canDeleteAll ? null : styles.deleteAllDisabled]}
            >
              <Text style={styles.deleteAllText}>Delete all events</Text>
            </Pressable>
          </View>
          <FlatList
            testID="events-list"
            style={styles.list}
            data={visible}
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
              <EventRow
                event={item}
                cameras={resource.data?.cameras ?? []}
                disabled={busy}
                onPress={() => onOpenEvent?.(item.id)}
                onDelete={() => {
                  setNotice(null);
                  setPending({ kind: 'one', id: item.id });
                }}
              />
            )}
          />
        </ResourceBody>
        <ConfirmDialog
          visible={pending != null}
          title={pending?.kind === 'all' ? 'Delete all events' : 'Delete event'}
          message={
            pending?.kind === 'all'
              ? deleteAllMessage(knownCount)
              : "Delete this event? This can't be undone."
          }
          confirmLabel={pending?.kind === 'all' ? 'Delete all' : 'Delete'}
          busy={busy}
          onCancel={() => {
            if (!busy) setPending(null);
          }}
          onConfirm={confirmDelete}
        />
      </View>
    </Screen>
  );
}

function EventRow({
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
  const color = ACTIVITY_COLOR[event.activity] ?? colors.muted;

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
  fill: {
    flex: 1,
  },
  toolbar: {
    paddingHorizontal: space.screen,
    paddingBottom: 10,
    gap: 8,
  },
  notice: {
    color: colors.online,
    fontSize: 14,
    fontWeight: '600',
  },
  actionError: {
    color: colors.danger,
    fontSize: 14,
  },
  deleteAll: {
    alignSelf: 'flex-start',
    backgroundColor: colors.danger,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  deleteAllDisabled: {
    opacity: 0.45,
  },
  deleteAllText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '700',
  },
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
