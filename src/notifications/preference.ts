import { Platform } from 'react-native';

const ENABLED_KEY = 'push-enabled';
const TOKEN_KEY = 'push-token';

export async function readPushPreference(): Promise<{ enabled: boolean; token: string | null }> {
  if (Platform.OS === 'web') return { enabled: false, token: null };
  const SecureStore = await import('expo-secure-store');
  const enabled = (await SecureStore.getItemAsync(ENABLED_KEY)) === 'true';
  const token = await SecureStore.getItemAsync(TOKEN_KEY);
  return { enabled, token };
}

export async function writePushPreference(enabled: boolean, token: string | null): Promise<void> {
  if (Platform.OS === 'web') return;
  const SecureStore = await import('expo-secure-store');
  await SecureStore.setItemAsync(ENABLED_KEY, enabled ? 'true' : 'false');
  if (token) {
    await SecureStore.setItemAsync(TOKEN_KEY, token);
    return;
  }
  await SecureStore.deleteItemAsync(TOKEN_KEY);
}
