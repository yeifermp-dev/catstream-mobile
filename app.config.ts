import type { ExpoConfig } from 'expo/config';

const apiBaseUrl = (process.env.EXPO_PUBLIC_API_BASE_URL ?? '').trim().replace(/\/$/, '');

function publicEnv(name: string): string {
  return (process.env[name] ?? '').trim();
}
const googleServicesFile = process.env.GOOGLE_SERVICES_JSON?.trim();

const config: ExpoConfig = {
  name: 'Catstream',
  slug: 'catstream',
  owner: 'yeifermpdev',
  version: '1.0.0',
  orientation: 'default',
  icon: './assets/icon.png',
  scheme: 'catstream',
  userInterfaceStyle: 'dark',
  extra: {
    apiBaseUrl,
    useFixtures: process.env.EXPO_PUBLIC_USE_FIXTURES === 'true',
    entraTenantId: publicEnv('EXPO_PUBLIC_ENTRA_TENANT_ID'),
    entraClientId: publicEnv('EXPO_PUBLIC_ENTRA_CLIENT_ID'),
    entraApiScope: publicEnv('EXPO_PUBLIC_ENTRA_API_SCOPE'),
    eas: {
      projectId:
        process.env.EXPO_PUBLIC_EAS_PROJECT_ID?.trim() || '08b56704-e586-43f7-b83c-24aa7c07400d',
    },
  },
  plugins: [
    'expo-router',
    'expo-status-bar',
    'expo-video',
    'expo-dev-client',
    'expo-secure-store',
    'expo-web-browser',
    'expo-notifications',
  ],
  ios: {
    supportsTablet: true,
    bundleIdentifier: 'com.yeifermpdev.catstream',
  },
  android: {
    package: 'com.yeifermpdev.catstream',
    ...(googleServicesFile ? { googleServicesFile } : {}),
    adaptiveIcon: {
      backgroundColor: '#101214',
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
  },
  androidStatusBar: {
    backgroundColor: '#101214',
    barStyle: 'light-content',
  },
  web: {
    favicon: './assets/favicon.png',
    bundler: 'metro',
    output: 'single',
    themeColor: '#101214',
  },
};

export default config;
