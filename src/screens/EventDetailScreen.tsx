import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { isNotFound } from '../api/apiError';
import { getApi } from '../api/client';
import { revokeSnapshotUrl } from '../api/snapshotUrl';
import { formatConfidence, formatWhen } from '../api/format';
import type { Api, CorrectionSubmission, EventCorrection, EventRecord } from '../api/types';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Screen } from '../components/Screen';
import { colors, space } from '../theme';
import { notifyEventsChanged } from './eventListSync';
import { ResourceBody } from './ResourceBody';

type Choice =
  | { kind: 'label'; label: string }
  | { kind: 'skip' }
  | { kind: 'unclear' };

type Phase =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; event: EventRecord; labels: string[] };

type SnapshotState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ready'; uri: string }
  | { status: 'error'; message: string };

const STATUS_CHOICES: { kind: 'skip' | 'unclear'; title: string }[] = [
  { kind: 'skip', title: 'Skip' },
  { kind: 'unclear', title: 'Unclear' },
];

function messageFrom(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

function labelNames(labels: { labels?: unknown } | null): string[] {
  if (!labels || !Array.isArray(labels.labels)) {
    throw new Error('Labels response was invalid.');
  }
  if (labels.labels.some((label) => typeof label !== 'string' || label.length === 0)) {
    throw new Error('Labels response was invalid.');
  }
  return labels.labels;
}

function initialChoice(event: EventRecord, labels: readonly string[]): Choice | null {
  const correction = event.correction;
  if (!correction) return null;
  if (correction.status === 'skip') return { kind: 'skip' };
  if (correction.status === 'unclear') return { kind: 'unclear' };
  if (correction.label && labels.includes(correction.label)) {
    return { kind: 'label', label: correction.label };
  }
  return null;
}

function submissionFor(choice: Choice): CorrectionSubmission {
  if (choice.kind === 'label') return { label: choice.label };
  return { status: choice.kind };
}

function correctionSummary(correction: EventCorrection): string {
  if (correction.status === 'skip') return 'Current correction: Skip';
  if (correction.status === 'unclear') return 'Current correction: Unclear';
  if (correction.label) return `Current correction: ${correction.label}`;
  return 'Current correction: labeled';
}

export function EventDetailScreen({
  api,
  eventId,
  onBack,
}: {
  api?: Api;
  eventId: string;
  onBack?: () => void;
}) {
  const client = useMemo(() => api ?? getApi(), [api]);
  const [phase, setPhase] = useState<Phase>({ status: 'loading' });
  const [choice, setChoice] = useState<Choice | null>(null);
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
          setPhase({ status: 'error', message: messageFrom(error, 'Something went wrong') });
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
            message: messageFrom(error, 'Snapshot could not be loaded.'),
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

  const select = useCallback((next: Choice) => {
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
        setSubmitError(messageFrom(error, 'Correction could not be saved.'));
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
        setSubmitError(messageFrom(error, 'Could not delete the event.'));
        setDeleting(false);
        setConfirmingDelete(false);
      });
  }, [client, deleting, onBack, ready]);

  const canSubmit = choice != null && !submitting && !deleting;

  return (
    <Screen
      title="Event"
      subtitle={ready ? formatWhen(ready.event.startedAt) : 'Predicted frame'}
    >
      <ResourceBody
        data={ready}
        error={phase.status === 'error' ? phase.message : null}
        loading={phase.status === 'loading'}
        onRetry={load}
      >
        {ready ? (
          <View testID="event-detail" style={styles.fill}>
            <ScrollView contentContainerStyle={styles.content} style={styles.scroll}>
              {onBack ? (
                <Pressable
                  testID="event-detail-back"
                  accessibilityRole="button"
                  onPress={onBack}
                  style={styles.back}
                >
                  <Text style={styles.backText}>Back</Text>
                </Pressable>
              ) : null}
              <SnapshotPane
                event={ready.event}
                snapshot={snapshot}
                onRetry={() => setSnapshotAttempt((attempt) => attempt + 1)}
                onDisplayError={(message) => setSnapshot({ status: 'error', message })}
              />
              <View style={styles.prediction}>
                <View style={styles.predictionItem}>
                  <Text style={styles.kicker}>Predicted label</Text>
                  <Text testID="predicted-label" style={styles.predictionValue}>
                    {ready.event.predictedLabel ?? '—'}
                  </Text>
                </View>
                <View style={styles.predictionItem}>
                  <Text style={styles.kicker}>Confidence</Text>
                  <Text testID="predicted-confidence" style={styles.predictionValue}>
                    {formatConfidence(ready.event.snapshotConfidence)}
                  </Text>
                </View>
              </View>
              {ready.event.correction ? (
                <View style={styles.correction}>
                  <Text testID="current-correction" style={styles.correctionText}>
                    {correctionSummary(ready.event.correction)}
                  </Text>
                  {ready.event.correction.updatedAt ? (
                    <Text style={styles.meta}>
                      Updated {formatWhen(ready.event.correction.updatedAt)}
                    </Text>
                  ) : null}
                </View>
              ) : null}
              <Text style={styles.kicker}>Correct the label</Text>
              <View accessibilityRole="radiogroup" accessibilityLabel="Correction" style={styles.choices}>
                {ready.labels.length === 0 ? (
                  <Text style={styles.meta}>No labels returned.</Text>
                ) : null}
                {ready.labels.map((label, index) => {
                  const selected = choice?.kind === 'label' && choice.label === label;
                  return (
                    <Pressable
                      key={`${label}-${index}`}
                      testID={`choice-label-${index}`}
                      accessibilityRole="radio"
                      accessibilityState={{ selected }}
                      onPress={() => select({ kind: 'label', label })}
                      style={[styles.choice, selected ? styles.choiceSelected : null]}
                    >
                      <Text style={[styles.choiceText, selected ? styles.choiceTextSelected : null]}>
                        {label}
                      </Text>
                    </Pressable>
                  );
                })}
                {STATUS_CHOICES.map((extra) => {
                  const selected = choice?.kind === extra.kind;
                  return (
                    <Pressable
                      key={extra.kind}
                      testID={`choice-${extra.kind}`}
                      accessibilityRole="radio"
                      accessibilityState={{ selected }}
                      onPress={() => select({ kind: extra.kind })}
                      style={[styles.choice, selected ? styles.choiceSelected : null]}
                    >
                      <Text style={[styles.choiceText, selected ? styles.choiceTextSelected : null]}>
                        {extra.title}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </ScrollView>
            <View style={styles.footer}>
              {saved ? (
                <Text testID="correction-success" style={styles.success}>
                  Correction saved.
                </Text>
              ) : null}
              {submitError ? (
                <Text testID="correction-error" style={styles.error}>
                  {submitError}
                </Text>
              ) : null}
              <Pressable
                testID="delete-event"
                accessibilityRole="button"
                accessibilityLabel="Delete event"
                accessibilityState={{ disabled: deleting || submitting }}
                disabled={deleting || submitting}
                onPress={() => setConfirmingDelete(true)}
                style={[styles.delete, deleting || submitting ? styles.submitDisabled : null]}
              >
                <Text style={styles.deleteText}>{deleting ? 'Deleting…' : 'Delete event'}</Text>
              </Pressable>
              <Pressable
                testID="correction-submit"
                accessibilityRole="button"
                accessibilityState={{ disabled: !canSubmit }}
                disabled={!canSubmit}
                onPress={onSubmit}
                style={[styles.submit, canSubmit ? null : styles.submitDisabled]}
              >
                <Text style={[styles.submitText, canSubmit ? null : styles.submitTextDisabled]}>
                  {submitting ? 'Submitting…' : 'Submit'}
                </Text>
              </Pressable>
            </View>
            <ConfirmDialog
              visible={confirmingDelete}
              title="Delete event"
              message="Delete this event? This can't be undone."
              confirmLabel="Delete"
              busy={deleting}
              onCancel={() => {
                if (!deleting) setConfirmingDelete(false);
              }}
              onConfirm={confirmDelete}
            />
          </View>
        ) : null}
      </ResourceBody>
    </Screen>
  );
}

function SnapshotPane({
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
  fill: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: space.screen,
    paddingBottom: 16,
    gap: 12,
  },
  back: {
    alignSelf: 'flex-start',
    paddingVertical: 4,
  },
  backText: {
    color: colors.food,
    fontSize: 15,
    fontWeight: '700',
  },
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
  prediction: {
    flexDirection: 'row',
    gap: 12,
  },
  predictionItem: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 4,
  },
  kicker: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  predictionValue: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
  },
  correction: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 4,
  },
  correctionText: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '600',
  },
  meta: {
    color: colors.muted,
    fontSize: 13,
  },
  choices: {
    gap: 8,
  },
  choice: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  choiceSelected: {
    borderColor: colors.food,
    backgroundColor: colors.surfaceRaised,
  },
  choiceText: {
    color: colors.text,
    fontSize: 16,
  },
  choiceTextSelected: {
    fontWeight: '700',
  },
  footer: {
    paddingHorizontal: space.screen,
    paddingTop: 8,
    paddingBottom: 16,
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  success: {
    color: colors.online,
    fontSize: 15,
    fontWeight: '600',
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
  submit: {
    backgroundColor: colors.food,
    borderRadius: 12,
    alignItems: 'center',
    paddingVertical: 14,
  },
  submitDisabled: {
    backgroundColor: colors.surfaceRaised,
  },
  submitText: {
    color: colors.bg,
    fontSize: 16,
    fontWeight: '700',
  },
  submitTextDisabled: {
    color: colors.muted,
  },
  delete: {
    borderWidth: 1,
    borderColor: colors.danger,
    borderRadius: 12,
    alignItems: 'center',
    paddingVertical: 12,
  },
  deleteText: {
    color: colors.danger,
    fontSize: 16,
    fontWeight: '700',
  },
});
