import { useCallback, useState } from 'react';

import { isNotFound } from '../../api/apiError';
import type { Api, Camera, EventRecord } from '../../api/types';
import { errorMessage } from '../../lib/errorMessage';
import { knownEventCount, nextHide, visibleEvents, type EventHide } from './eventList';

export interface EventsPayload {
  events: EventRecord[];
  cameras: Camera[];
}

type PendingDelete = { kind: 'one'; id: string } | { kind: 'all' };

const EMPTY_HIDE: EventHide = { data: null, ids: new Set(), cleared: false };

export function useEventDeletes(client: Api, data: EventsPayload | null) {
  const [hide, setHide] = useState<EventHide>(EMPTY_HIDE);
  const [pending, setPending] = useState<PendingDelete | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loaded = data?.events ?? [];
  const visible = visibleEvents(loaded, hide, data);
  const knownCount = knownEventCount(loaded.length, visible.length, data != null);
  const canDeleteAll = !busy && visible.length > 0;

  const hideEvent = useCallback(
    (id: string) => {
      setHide(nextHide(hide, data, id));
    },
    [data, hide],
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
            setHide({ data, ids: new Set(), cleared: true });
            setNotice(`Deleted ${result.deleted} events`);
          });
    void request
      .catch((error: unknown) => {
        if (current.kind === 'one' && isNotFound(error)) {
          hideEvent(current.id);
          return;
        }
        setActionError(errorMessage(error, 'Could not delete events.'));
      })
      .finally(() => {
        setBusy(false);
        setPending(null);
      });
  }, [busy, client, data, hideEvent, pending]);

  const askDeleteOne = useCallback((id: string) => {
    setNotice(null);
    setPending({ kind: 'one', id });
  }, []);

  const askDeleteAll = useCallback(() => {
    setNotice(null);
    setPending({ kind: 'all' });
  }, []);

  const cancelDelete = useCallback(() => {
    if (!busy) setPending(null);
  }, [busy]);

  return {
    pending,
    busy,
    actionError,
    notice,
    visible,
    knownCount,
    canDeleteAll,
    confirmDelete,
    askDeleteOne,
    askDeleteAll,
    cancelDelete,
  };
}
