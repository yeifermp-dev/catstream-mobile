import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { formatWhen } from '../../api/format';
import type { Api } from '../../api/types';
import { ResourceBody } from '../../components/ResourceBody';
import { Screen } from '../../components/Screen';
import { colors, space } from '../../theme';
import { CorrectionPicker } from './CorrectionPicker';
import { EventDetailActions } from './EventDetailActions';
import { PredictionSummary } from './PredictionSummary';
import { SnapshotPane } from './SnapshotPane';
import { useEventDetail } from './useEventDetail';

export function EventDetailScreen({
  api,
  eventId,
  onBack,
}: {
  api?: Api;
  eventId: string;
  onBack?: () => void;
}) {
  const detail = useEventDetail({ api, eventId, onBack });
  const ready = detail.ready;

  return (
    <Screen title="Event" subtitle={ready ? formatWhen(ready.event.startedAt) : 'Predicted frame'}>
      <ResourceBody
        data={ready}
        error={detail.phase.status === 'error' ? detail.phase.message : null}
        loading={detail.phase.status === 'loading'}
        onRetry={detail.load}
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
                snapshot={detail.snapshot}
                onRetry={detail.retrySnapshot}
                onDisplayError={detail.onSnapshotDisplayError}
              />
              <PredictionSummary event={ready.event} />
              <CorrectionPicker labels={ready.labels} choice={detail.choice} onSelect={detail.select} />
            </ScrollView>
            <EventDetailActions
              saved={detail.saved}
              submitError={detail.submitError}
              submitting={detail.submitting}
              deleting={detail.deleting}
              canSubmit={detail.canSubmit}
              confirmingDelete={detail.confirmingDelete}
              onAskDelete={detail.askDelete}
              onCancelDelete={detail.cancelDelete}
              onConfirmDelete={detail.confirmDelete}
              onSubmit={detail.onSubmit}
            />
          </View>
        ) : null}
      </ResourceBody>
    </Screen>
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
});
