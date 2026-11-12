import type { EntraAccount } from './entraTypes';

/** Native builds do not load MSAL. Web uses entra.web.ts. */
export function entraEnabled(): boolean {
  return false;
}

export async function prepareEntra(): Promise<EntraAccount | null> {
  return null;
}

export async function signInWithEntra(): Promise<void> {}

export async function signOutFromEntra(): Promise<void> {}

export function currentEntraAccount(): EntraAccount | null {
  return null;
}

export function entraMissingKeys(): string[] {
  return [];
}
