import { StyleSheet, Text, View } from 'react-native';

import type { DailyCatStats } from '../../api/types';
import { colors } from '../../theme';

export function CatCard({ cat }: { cat: DailyCatStats }) {
  return (
    <View style={styles.card}>
      <Text style={styles.name}>{cat.cat}</Text>
      <View style={styles.counts}>
        <Count label="Eating" value={cat.eating} accent={colors.food} />
        <Count label="Drinking" value={cat.drinking} accent={colors.water} />
      </View>
    </View>
  );
}

function Count({ label, value, accent }: { label: string; value: number; accent: string }) {
  return (
    <View style={styles.count}>
      <Text style={[styles.value, { color: accent }]}>{value}</Text>
      <Text style={styles.countLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    gap: 14,
  },
  name: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '700',
  },
  counts: {
    flexDirection: 'row',
    gap: 12,
  },
  count: {
    flex: 1,
    backgroundColor: colors.surfaceRaised,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  value: {
    fontSize: 32,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  countLabel: {
    color: colors.muted,
    fontSize: 13,
    marginTop: 2,
  },
});
