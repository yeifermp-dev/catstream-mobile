import { missingEntraKeys, readEntraConfig, shouldUseEntra, warnIncompleteEntra } from '../api/entraConfig';
import {
  browserEntraAccount,
  browserEntraSignIn,
  browserEntraSignOut,
  startBrowserEntra,
} from './entraWeb';
import type { EntraAccount } from './entraTypes';

export function entraEnabled(): boolean {
  return shouldUseEntra('web', readEntraConfig());
}

export async function prepareEntra(): Promise<EntraAccount | null> {
  const config = readEntraConfig();
  if (!config) return null;
  return startBrowserEntra(config);
}

export async function signInWithEntra(): Promise<void> {
  await browserEntraSignIn();
}

export async function signOutFromEntra(): Promise<void> {
  await browserEntraSignOut();
}

export function currentEntraAccount(): EntraAccount | null {
  return browserEntraAccount();
}

export function entraMissingKeys(): string[] {
  const missing = missingEntraKeys();
  warnIncompleteEntra(missing);
  return missing;
}
