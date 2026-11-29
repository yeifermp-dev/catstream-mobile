import { useCallback, useEffect, useRef, useState } from 'react';

import { isNotFound } from '../../api/apiError';
import { revokeSnapshotUrl } from '../../api/snapshotUrl';
import type { Api, EventRecord } from '../../api/types';
import { useApi } from '../../hooks/useApi';
import { errorMessage } from '../../lib/errorMessage';
import { initialChoice, submissionFor, type CorrectionChoice } from './correction';
import { notifyEventsChanged } from './eventListSync';
import { labelNames } from './labels';

export type DetailPhase =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; event: EventRecord; labels: string[] };

export type SnapshotState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ready'; uri: string }
  | { status: 'error'; message: string };

export function useEventDetail({
  api,
  eventId,
  onBack,
}: {
  api?: Api;
  eventId: string;
  onBack?: () => void;
}) {
  const client = useApi(api);
  const [phase, setPhase] = useState<DetailPhase>({ status: 'loading' });
  const [choice, setChoice] = useState<CorrectionChoice | null>(null);
  const [snapshot, setSnapshot] = useState<SnapshotState>({ status: 'idle' });
  const [snapshotAttempt, setSnapshotAttempt] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const requestId = useRef(0);

  const load = useCallback(() => {
    const request = ++requestId.current;
    void Promise.resolve().then(() => {
      if (request !== requestId.current) return;
      setSaved(false);
      setSubmitError(null);
      setSnapshot({ status: 'idle' });
      if (!eventId) {
        setPhase({ status: 'error', message: 'Missing event.' });
        return;
      }
      setPhase({ status: 'loading' });
      return Promise.all([client.getEvent(eventId), client.getLabels()])
        .then(([event, labels]) => {
          if (request !== requestId.current) return;
          const names = labelNames(labels);
          setChoice(initialChoice(event, names));
          setPhase({ status: 'ready', event, labels: names });
        })
        .catch((error: unknown) => {
          if (request !== requestId.current) return;
          setPhase({ status: 'error', message: errorMessage(error, 'Something went wrong') });
        });
    });
  }, [client, eventId]);

  useEffect(() => {
    load();
  }, [load]);

  const ready = phase.status === 'ready' ? phase : null;
  const snapshotEventId = ready?.event.hasSnapshot ? ready.event.id : null;

  useEffect(() => {
    if (!snapshotEventId) return;
    let cancelled = false;
    void Promise.resolve()
      .then(() => {
        if (cancelled) return undefined;
        setSnapshot({ status: 'loading' });
        return client.getEventSnapshot(snapshotEventId);
      })
      .then((uri) => {
        if (cancelled || uri === undefined) return;
        setSnapshot({ status: 'ready', uri });
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setSnapshot({
            status: 'error',
            message: errorMessage(error, 'Snapshot could not be loaded.'),
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [client, snapshotEventId, snapshotAttempt]);

  useEffect(() => {
    if (snapshot.status !== 'ready') return;
    const url = snapshot.uri;
    return () => revokeSnapshotUrl(url);
  }, [snapshot]);

  const select = useCallback((next: CorrectionChoice) => {
    setChoice(next);
    setSaved(false);
    setSubmitError(null);
  }, []);

  const onSubmit = useCallback(() => {
    if (!ready || !choice || submitting || deleting) return;
    const body = submissionFor(choice);
    setSubmitting(true);
    setSubmitError(null);
    setSaved(false);
    void client
      .putEventCorrection(ready.event.id, body)
      .then((correction) => {
        setPhase((current) => {
          if (current.status !== 'ready') return current;
          return { ...current, event: { ...current.event, correction } };
        });
        setSaved(true);
      })
      .catch((error: unknown) => {
        setSubmitError(errorMessage(error, 'Correction could not be saved.'));
      })
      .finally(() => {
        setSubmitting(false);
      });
  }, [choice, client, deleting, ready, submitting]);

  const confirmDelete = useCallback(() => {
    if (!ready || deleting) return;
    const id = ready.event.id;
    setDeleting(true);
    setSubmitError(null);
    void client
      .deleteEvent(id)
      .then(() => {
        notifyEventsChanged();
        onBack?.();
      })
      .catch((error: unknown) => {
        if (isNotFound(error)) {
          notifyEventsChanged();
          onBack?.();
          return;
        }
        setSubmitError(errorMessage(error, 'Could not delete the event.'));
        setDeleting(false);
        setConfirmingDelete(false);
      });
  }, [client, deleting, onBack, ready]);

  const canSubmit = choice != null && !submitting && !deleting;

  return {
    phase,
    ready,
    choice,
    snapshot,
    submitting,
    deleting,
    confirmingDelete,
    submitError,
    saved,
    canSubmit,
    load,
    select,
    onSubmit,
    confirmDelete,
    retrySnapshot: () => setSnapshotAttempt((attempt) => attempt + 1),
    onSnapshotDisplayError: (message: string) => setSnapshot({ status: 'error', message }),
    askDelete: () => setConfirmingDelete(true),
    cancelDelete: () => {
      if (!deleting) setConfirmingDelete(false);
    },
  };
}
