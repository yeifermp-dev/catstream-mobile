import type { ExpoConfig } from 'expo/config';

const apiBaseUrl = process.env.EXPO_PUBLIC_API_BASE_URL?.trim() || 'https://api.example.com';

const config: ExpoConfig = {
  name: 'Catstream',
  slug: 'catstream',
  version: '1.0.0',
  orientation: 'default',
  icon: './assets/icon.png',
  scheme: 'catstream',
  userInterfaceStyle: 'dark',
  extra: {
    apiBaseUrl,
    useFixtures: process.env.EXPO_PUBLIC_USE_FIXTURES === 'true',
  },
  plugins: ['expo-router', 'expo-status-bar', 'expo-video'],
  ios: {
    supportsTablet: true,
    bundleIdentifier: 'com.example.catstream',
  },
  android: {
    package: 'com.example.catstream',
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
  },
};

export default config;
