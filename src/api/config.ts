import Constants from 'expo-constants';

export const PLACEHOLDER_API_BASE_URL = 'https://api.example.com';

type ExtraConfig = {
  apiBaseUrl?: unknown;
  useFixtures?: unknown;
};

function readExtra(): ExtraConfig {
  const extra = Constants.expoConfig?.extra;
  if (extra && typeof extra === 'object') {
    return extra as ExtraConfig;
  }
  return {};
}

export function getApiBaseUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_BASE_URL?.trim();
  if (fromEnv) return fromEnv.replace(/\/$/, '');

  const fromExtra = readExtra().apiBaseUrl;
  if (typeof fromExtra === 'string' && fromExtra.trim()) {
    return fromExtra.trim().replace(/\/$/, '');
  }

  return PLACEHOLDER_API_BASE_URL;
}

export function fixturesEnabled(): boolean {
  if (process.env.EXPO_PUBLIC_USE_FIXTURES === 'true') return true;
  return readExtra().useFixtures === true;
}
