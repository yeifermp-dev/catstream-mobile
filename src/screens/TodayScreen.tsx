import { useCallback } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { getDeviceTimeZone, todayInTimeZone } from '../api/format';
import type { Api, DailyCatStats, DailyStats } from '../api/types';
import { ListRefreshControl } from '../components/ListRefreshControl';
import { ResourceBody } from '../components/ResourceBody';
import { Screen } from '../components/Screen';
import { useApi } from '../hooks/useApi';
import { useResource } from '../hooks/useResource';
import { colors, space } from '../theme';

export function TodayScreen({ api }: { api?: Api }) {
  const client = useApi(api);
  const load = useCallback((): Promise<DailyStats> => {
    const tz = getDeviceTimeZone();
    return client.getDailyStats({ date: todayInTimeZone(tz), tz });
  }, [client]);
  const resource = useResource(load);

  return (
    <Screen title="Today" subtitle="Meals since local midnight">
      <ResourceBody
        data={resource.data}
        error={resource.error}
        loading={resource.loading}
        onRetry={resource.refresh}
      >
        <ScrollView
          testID="today-scroll"
          contentContainerStyle={styles.content}
          refreshControl={
            <ListRefreshControl refreshing={resource.refreshing} onRefresh={resource.refresh} />
          }
        >
          {resource.data ? (
            <>
              <Text style={styles.meta}>
                {resource.data.date} · {resource.data.timezone}
              </Text>
              {resource.data.cats.length === 0 ? (
                <Text style={styles.empty}>No meals recorded today.</Text>
              ) : (
                resource.data.cats.map((cat) => <CatCard key={cat.cat} cat={cat} />)
              )}
            </>
          ) : null}
        </ScrollView>
      </ResourceBody>
    </Screen>
  );
}

function CatCard({ cat }: { cat: DailyCatStats }) {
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
  content: {
    paddingHorizontal: space.screen,
    paddingBottom: 28,
    gap: 12,
  },
  meta: {
    color: colors.muted,
    fontSize: 13,
  },
  empty: {
    color: colors.muted,
    fontSize: 15,
  },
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
