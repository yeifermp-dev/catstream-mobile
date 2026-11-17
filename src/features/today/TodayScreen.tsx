import { ScrollView, StyleSheet, Text } from 'react-native';

import type { Api } from '../../api/types';
import { ListRefreshControl } from '../../components/ListRefreshControl';
import { ResourceBody } from '../../components/ResourceBody';
import { Screen } from '../../components/Screen';
import { colors, space } from '../../theme';
import { CatCard } from './CatCard';
import { useToday } from './useToday';

export function TodayScreen({ api }: { api?: Api }) {
  const resource = useToday(api);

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
});
