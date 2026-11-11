import { createElement, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { applyAuthHeaders, getAuthHeaders } from '../api/auth';
import { colors } from '../theme';

type VideoEl = HTMLVideoElement;

function canPlayNativeHls(video: VideoEl): boolean {
  const support = video.canPlayType('application/vnd.apple.mpegurl');
  return support === 'probably' || support === 'maybe';
}

/**
 * Web player. A relative playlist URL stays on the page origin, so same-origin
 * segment URLs do too. Safari cannot attach request headers; credentialed
 * playback sends cookies. Other browsers use hls.js xhrSetup, which calls
 * getAuthHeaders() and sets withCredentials so cookies are sent as well.
 */
export function CameraPlayer({ uri, label }: { uri: string; label: string }) {
  const videoRef = useRef<VideoEl | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    let destroyed = false;
    let hls: import('hls.js').default | null = null;

    const onError = () => {
      if (!destroyed) setFailed(true);
    };
    video.addEventListener('error', onError);

    const start = async () => {
      if (canPlayNativeHls(video)) {
        video.crossOrigin = 'use-credentials';
        video.src = uri;
        return;
      }

      const { default: Hls } = await import('hls.js');
      if (destroyed) return;
      if (!Hls.isSupported()) {
        setFailed(true);
        return;
      }

      const headers = getAuthHeaders();
      hls = new Hls({
        xhrSetup: (xhr) => {
          xhr.withCredentials = true;
          applyAuthHeaders(xhr, headers);
        },
      });
      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (data.fatal && !destroyed) setFailed(true);
      });
      hls.loadSource(uri);
      hls.attachMedia(video);
    };

    void start();

    return () => {
      destroyed = true;
      video.removeEventListener('error', onError);
      video.removeAttribute('src');
      video.load();
      hls?.destroy();
    };
  }, [uri]);

  return (
    <View style={styles.frame} accessibilityLabel={label}>
      {createElement('video', {
        ref: videoRef,
        controls: true,
        playsInline: true,
        muted: true,
        style: {
          width: '100%',
          height: '100%',
          backgroundColor: '#000',
          objectFit: 'contain',
        },
      })}
      {failed ? (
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
