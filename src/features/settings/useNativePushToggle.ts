import { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';

import { getApi } from '../../api/client';
import { errorMessage } from '../../lib/errorMessage';
import { acquireDevicePushToken } from '../../notifications/devicePush';
import { readPushPreference, writePushPreference } from '../../notifications/preference';
import { syncPushRegistration } from '../../notifications/push';
import { nativePushPlatform } from './nativePlatform';

export function useNativePushToggle() {
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    void readPushPreference().then((preference) => {
      setEnabled(preference.enabled);
    });
  }, []);

  const onToggle = useCallback(async (next: boolean) => {
    setBusy(true);
    setMessage(null);
    try {
      const preference = await readPushPreference();
      const platform = nativePushPlatform(Platform.OS);
      if (!next) {
        await syncPushRegistration({
          enabled: false,
          previousToken: preference.token,
          nextToken: null,
          platform,
          api: getApi(),
        });
        await writePushPreference(false, null);
        setEnabled(false);
        return;
      }
      const token = await acquireDevicePushToken();
      const registered = await syncPushRegistration({
        enabled: true,
        previousToken: preference.token,
        nextToken: token,
        platform,
        api: getApi(),
      });
      await writePushPreference(true, registered);
      setEnabled(true);
    } catch (error) {
      setMessage(errorMessage(error, 'Could not update notifications'));
    } finally {
      setBusy(false);
    }
  }, []);

  return { enabled, busy, message, onToggle };
}
