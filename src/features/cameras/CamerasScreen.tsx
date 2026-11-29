import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import type { Api } from '../../api/types';
import { ListRefreshControl } from '../../components/ListRefreshControl';
import { ResourceBody } from '../../components/ResourceBody';
import { Screen } from '../../components/Screen';
import { colors, space } from '../../theme';
import { CameraCard } from './CameraCard';
import { CAMERA_GRID_BREAKPOINT, healthLabel } from './cameraDisplay';
import { useCameras } from './useCameras';

export function CamerasScreen({ api }: { api?: Api }) {
  const resource = useCameras(api);
  const { width } = useWindowDimensions();
  const sideBySide = width >= CAMERA_GRID_BREAKPOINT;

  return (
    <Screen title="Cameras" subtitle="Live views">
      <ResourceBody
        data={resource.data}
        error={resource.error}
        loading={resource.loading}
        onRetry={resource.refresh}
      >
        <ScrollView
          testID="cameras-scroll"
          contentContainerStyle={styles.content}
          refreshControl={
            <ListRefreshControl refreshing={resource.refreshing} onRefresh={resource.refresh} />
          }
        >
          {resource.data ? (
            <>
              <Text style={styles.health}>{healthLabel(resource.data.health)}</Text>
              <View style={[styles.grid, sideBySide && styles.gridWide]}>
                {resource.data.cameras.map((camera) => (
                  <CameraCard key={camera.id} camera={camera} wide={sideBySide} />
                ))}
              </View>
              {resource.data.cameras.length === 0 ? (
                <Text style={styles.empty}>No cameras reported.</Text>
              ) : null}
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
  health: {
    color: colors.muted,
    fontSize: 13,
  },
  grid: {
    gap: 12,
  },
  gridWide: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  empty: {
    color: colors.muted,
    fontSize: 15,
  },
});
