import { useEvent } from 'expo';
import { useVideoPlayer, VideoView } from 'expo-video';
import { StyleSheet, Text, View } from 'react-native';

import { getAuthHeaders } from '../api/auth';
import { colors } from '../theme';

export function CameraPlayer({ uri, label }: { uri: string; label: string }) {
  const player = useVideoPlayer(
    {
      uri,
      contentType: 'hls',
      headers: getAuthHeaders(),
    },
    (instance) => {
      instance.muted = true;
    },
  );
  const { status } = useEvent(player, 'statusChange', { status: player.status });

  return (
    <View style={styles.frame} accessibilityLabel={label}>
      <VideoView
        player={player}
        style={styles.video}
        nativeControls
        contentFit="contain"
        allowsPictureInPicture={false}
      />
      {status === 'error' ? (
        <View style={styles.overlay} pointerEvents="none">
          <Text style={styles.overlayText}>Stream unavailable</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    width: '100%',
    aspectRatio: 16 / 9,
    backgroundColor: '#000',
    borderRadius: 12,
    overflow: 'hidden',
  },
  video: {
    width: '100%',
    height: '100%',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
  },
  overlayText: {
    color: colors.text,
    fontSize: 14,
  },
});
