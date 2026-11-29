import { useCallback, useEffect } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import type { Api } from '../../api/types';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { ListRefreshControl } from '../../components/ListRefreshControl';
import { ResourceBody } from '../../components/ResourceBody';
import { Screen } from '../../components/Screen';
import { useApi } from '../../hooks/useApi';
import { useResource } from '../../hooks/useResource';
import { colors, space } from '../../theme';
import { deleteAllMessage, EVENTS_PAGE_SIZE } from './eventList';
import { subscribeEventList } from './eventListSync';
import { EventRow } from './EventRow';
import { useEventDeletes, type EventsPayload } from './useEventDeletes';

export function EventsScreen({
  api,
  focus,
  onOpenEvent,
}: {
  api?: Api;
  focus?: { eventId?: string; cameraId?: string };
  onOpenEvent?: (eventId: string) => void;
}) {
  const client = useApi(api);
  const load = useCallback(async (): Promise<EventsPayload> => {
    const [events, cameras] = await Promise.all([
      client.getEvents({ limit: EVENTS_PAGE_SIZE }),
      client.getCameras(),
    ]);
    return { events, cameras };
  }, [client]);
  const resource = useResource(load);
  const deletes = useEventDeletes(client, resource.data);

  const refresh = resource.refresh;
  useEffect(() => subscribeEventList(refresh), [refresh]);

  return (
    <Screen title="Events" subtitle="Latest visits">
      <View style={styles.fill}>
        <ResourceBody
          data={resource.data}
          error={resource.error}
          loading={resource.loading}
          onRetry={resource.refresh}
        >
          {focus?.eventId ? <Text style={styles.focus}>Notification {focus.eventId}</Text> : null}
          <View style={styles.toolbar}>
            {deletes.notice ? (
              <Text testID="delete-notice" style={styles.notice}>
                {deletes.notice}
              </Text>
            ) : null}
            {deletes.actionError ? (
              <Text testID="delete-error" style={styles.actionError}>
                {deletes.actionError}
              </Text>
            ) : null}
            <Pressable
              testID="delete-all-events"
              accessibilityRole="button"
              accessibilityState={{ disabled: !deletes.canDeleteAll }}
              disabled={!deletes.canDeleteAll}
              onPress={deletes.askDeleteAll}
              style={[styles.deleteAll, deletes.canDeleteAll ? null : styles.deleteAllDisabled]}
            >
              <Text style={styles.deleteAllText}>Delete all events</Text>
            </Pressable>
          </View>
          <FlatList
            testID="events-list"
            style={styles.list}
            data={deletes.visible}
            keyExtractor={(item) => item.id}
            refreshControl={
              <ListRefreshControl refreshing={resource.refreshing} onRefresh={resource.refresh} />
            }
            contentContainerStyle={styles.content}
            ListEmptyComponent={<Text style={styles.empty}>No events yet.</Text>}
            renderItem={({ item }) => (
              <EventRow
                event={item}
                cameras={resource.data?.cameras ?? []}
                disabled={deletes.busy}
                onPress={() => onOpenEvent?.(item.id)}
                onDelete={() => deletes.askDeleteOne(item.id)}
              />
            )}
          />
        </ResourceBody>
        <ConfirmDialog
          visible={deletes.pending != null}
          title={deletes.pending?.kind === 'all' ? 'Delete all events' : 'Delete event'}
          message={
            deletes.pending?.kind === 'all'
              ? deleteAllMessage(deletes.knownCount)
              : "Delete this event? This can't be undone."
          }
          confirmLabel={deletes.pending?.kind === 'all' ? 'Delete all' : 'Delete'}
          busy={deletes.busy}
          onCancel={deletes.cancelDelete}
          onConfirm={deletes.confirmDelete}
        />
      </View>
    </Screen>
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
});
