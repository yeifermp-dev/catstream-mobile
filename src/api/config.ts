import Constants from 'expo-constants';

type ExtraConfig = {
  apiBaseUrl?: unknown;
  useFixtures?: unknown;
};

export const MISSING_API_BASE_URL = 'API base URL not configured';

function readExtra(): ExtraConfig {
  const extra = Constants.expoConfig?.extra;
  if (extra && typeof extra === 'object') {
    return extra as ExtraConfig;
  }
  return {};
}

/**
 * An explicit empty env value wins over Expo extra, so a web export that sets
 * EXPO_PUBLIC_API_BASE_URL to empty does not inherit a baked-in placeholder.
 * Unset env and an empty extra both mean "not configured".
 */
export function configuredBaseUrl(envValue: string | undefined, extraValue: unknown): string {
  if (typeof envValue === 'string') {
    return envValue.trim().replace(/\/$/, '');
  }
  if (typeof extraValue === 'string') {
    return extraValue.trim().replace(/\/$/, '');
  }
  return '';
}

export function getConfiguredApiBaseUrl(): string {
  return configuredBaseUrl(process.env.EXPO_PUBLIC_API_BASE_URL, readExtra().apiBaseUrl);
}

export function readPageOrigin(): string | null {
  const origin = (globalThis as { location?: { origin?: string } }).location?.origin;
  if (!origin || origin === 'null') return null;
  return origin.replace(/\/$/, '');
}

export function fixturesEnabled(): boolean {
  if (process.env.EXPO_PUBLIC_USE_FIXTURES === 'true') return true;
  return readExtra().useFixtures === true;
}
