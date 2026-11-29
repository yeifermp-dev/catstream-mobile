import { StyleSheet, Text, View } from 'react-native';

import { formatConfidence, formatWhen } from '../../api/format';
import type { EventRecord } from '../../api/types';
import { colors } from '../../theme';
import { correctionSummary } from './correction';

export function PredictionSummary({ event }: { event: EventRecord }) {
  return (
    <>
      <View style={styles.prediction}>
        <View style={styles.predictionItem}>
          <Text style={styles.kicker}>Predicted label</Text>
          <Text testID="predicted-label" style={styles.predictionValue}>
            {event.predictedLabel ?? '—'}
          </Text>
        </View>
        <View style={styles.predictionItem}>
          <Text style={styles.kicker}>Confidence</Text>
          <Text testID="predicted-confidence" style={styles.predictionValue}>
            {formatConfidence(event.snapshotConfidence)}
          </Text>
        </View>
      </View>
      {event.correction ? (
        <View style={styles.correction}>
          <Text testID="current-correction" style={styles.correctionText}>
            {correctionSummary(event.correction)}
          </Text>
          {event.correction.updatedAt ? (
            <Text style={styles.meta}>Updated {formatWhen(event.correction.updatedAt)}</Text>
          ) : null}
        </View>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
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
});
