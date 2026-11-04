import * as Crypto from 'expo-crypto';
import * as WebBrowser from 'expo-web-browser';

import { currentAccessSession } from './auth';
import {
  ACCESS_REDIRECT_URI,
  signInWithAccess,
  type PkcePair,
} from './accessFlow';
import { saveAccessSession } from './accessStore';
import { getConfiguredApiBaseUrl } from './config';

WebBrowser.maybeCompleteAuthSession();

export async function signInOnDevice(): Promise<void> {
  const session = await signInWithAccess({
    apiBaseUrl: getConfiguredApiBaseUrl(),
    redirectUri: ACCESS_REDIRECT_URI,
    pkce: await createPkcePair(),
    existingClientId: currentAccessSession()?.clientId ?? null,
    prompt: async (url) => {
      const result = await WebBrowser.openAuthSessionAsync(url, ACCESS_REDIRECT_URI);
      if (result.type === 'success') return { type: 'success', url: result.url };
      if (result.type === 'cancel' || result.type === 'dismiss') return { type: result.type };
      return { type: 'error' };
    },
  });
  await saveAccessSession(session);
}

export async function signOutOnDevice(): Promise<void> {
  await saveAccessSession(null);
}

async function createPkcePair(): Promise<PkcePair> {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const bytes = await Crypto.getRandomBytesAsync(32);
    const verifier = bytesToBase64Url(bytes);
    const digest = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, verifier, {
      encoding: Crypto.CryptoEncoding.BASE64,
    });
    const challenge = digest.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
    if (/^[A-Za-z0-9]/.test(challenge)) return { verifier, challenge };
  }
  throw new Error('Could not create a PKCE challenge');
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}
