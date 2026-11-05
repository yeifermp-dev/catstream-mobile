import { Platform } from 'react-native';

import { refreshAccessSession, sessionNeedsRefresh, type AccessSession } from './accessFlow';
import { currentAccessSession, rememberAccessSession } from './auth';

const SESSION_KEY = 'access-session';

export async function loadStoredAccessSession(): Promise<void> {
  if (Platform.OS === 'web') return;
  const raw = await readSecure(SESSION_KEY);
  if (!raw) return;
  rememberAccessSession(JSON.parse(raw) as AccessSession);
}

export async function saveAccessSession(session: AccessSession | null): Promise<void> {
  rememberAccessSession(session);
  if (Platform.OS === 'web') return;
  if (!session) {
    await deleteSecure(SESSION_KEY);
    return;
  }
  await writeSecure(SESSION_KEY, JSON.stringify(session));
}

export async function ensureFreshAccessToken(fetchImpl: typeof fetch = fetch): Promise<void> {
  const session = currentAccessSession();
  if (!sessionNeedsRefresh(session, Date.now()) || !session) return;
  try {
    const next = await refreshAccessSession(session, fetchImpl, Date.now());
    await saveAccessSession(next);
  } catch (error) {
    await saveAccessSession(null);
    throw error;
  }
}

async function readSecure(key: string): Promise<string | null> {
  const SecureStore = await import('expo-secure-store');
  return SecureStore.getItemAsync(key);
}

async function writeSecure(key: string, value: string): Promise<void> {
  const SecureStore = await import('expo-secure-store');
  await SecureStore.setItemAsync(key, value);
}

async function deleteSecure(key: string): Promise<void> {
  const SecureStore = await import('expo-secure-store');
  await SecureStore.deleteItemAsync(key);
}
