import {
  InteractionRequiredAuthError,
  PublicClientApplication,
  type AccountInfo,
} from '@azure/msal-browser';

import { entraAuthority, type EntraConfig } from '../api/entraConfig';
import { rememberEntraAccessToken } from '../api/auth';
import { setAccessTokenProvider, setUnauthenticatedHandler } from './apiToken';
import type { EntraAccount } from './entraTypes';

/** Tab session only. Closing the tab drops the Entra cache. */
export const ENTRA_CACHE_LOCATION = 'sessionStorage' as const;

export interface EntraTokenAccount {
  username: string;
}

export interface EntraTokenClient {
  initialize(): Promise<void>;
  handleRedirectPromise(): Promise<{ account?: EntraTokenAccount | null } | null>;
  getAllAccounts(): EntraTokenAccount[];
  setActiveAccount(account: EntraTokenAccount | null): void;
  loginRedirect(request: { scopes: string[] }): Promise<void>;
  logoutRedirect(): Promise<void>;
  acquireTokenSilent(request: {
    scopes: string[];
    account: EntraTokenAccount;
    forceRefresh: boolean;
  }): Promise<{ accessToken: string }>;
  acquireTokenRedirect(request: { scopes: string[]; account: EntraTokenAccount }): Promise<void>;
}

export function buildEntraMsalConfig(config: EntraConfig, redirectUri: string) {
  return {
    auth: {
      clientId: config.clientId,
      authority: entraAuthority(config.tenantId),
      redirectUri,
    },
    cache: {
      cacheLocation: ENTRA_CACHE_LOCATION,
    },
  };
}

export function currentRedirectUri(): string {
  const origin = (globalThis as { location?: { origin?: string } }).location?.origin;
  if (!origin || origin === 'null') {
    throw new Error('Entra redirect URI is unavailable.');
  }
  return origin;
}

export function isInteractionRequired(error: unknown): boolean {
  if (error instanceof InteractionRequiredAuthError) return true;
  if (!error || typeof error !== 'object') return false;
  const record = error as { name?: string; errorCode?: string };
  return (
    record.name === 'InteractionRequiredAuthError' ||
    record.errorCode === 'interaction_required' ||
    record.errorCode === 'consent_required' ||
    record.errorCode === 'login_required'
  );
}

export async function acquireEntraAccessToken(
  client: EntraTokenClient,
  account: EntraTokenAccount,
  scope: string,
  forceRefresh: boolean,
): Promise<string | null> {
  try {
    const result = await client.acquireTokenSilent({
      scopes: [scope],
      account,
      forceRefresh,
    });
    return result.accessToken || null;
  } catch (error) {
    if (!isInteractionRequired(error)) throw error;
    await client.acquireTokenRedirect({ scopes: [scope], account });
    return null;
  }
}

export async function establishEntraSession(
  client: EntraTokenClient,
  scope: string,
): Promise<EntraAccount | null> {
  await client.initialize();
  const redirected = await client.handleRedirectPromise();
  const account = redirected?.account ?? client.getAllAccounts()[0] ?? null;
  if (!account?.username) {
    rememberEntraAccessToken(null);
    setAccessTokenProvider(null);
    return null;
  }
  client.setActiveAccount(account);
  const readToken = async (forceRefresh: boolean) => {
    const token = await acquireEntraAccessToken(client, account, scope, forceRefresh);
    rememberEntraAccessToken(token);
    return token;
  };
  setAccessTokenProvider(readToken);
  await readToken(false);
  return { username: account.username };
}

export function createMsalTokenClient(config: EntraConfig, redirectUri: string): EntraTokenClient {
  const application = new PublicClientApplication(buildEntraMsalConfig(config, redirectUri));

  function accountInfo(username: string): AccountInfo {
    const match = application.getAllAccounts().find((item) => item.username === username);
    if (!match) {
      throw new Error('Entra account is not in the session cache.');
    }
    return match;
  }

  return {
    initialize: () => application.initialize(),
    async handleRedirectPromise() {
      const result = await application.handleRedirectPromise();
      if (!result?.account?.username) return result ? { account: null } : null;
      return { account: { username: result.account.username } };
    },
    getAllAccounts: () =>
      application
        .getAllAccounts()
        .filter((account) => account.username)
        .map((account) => ({ username: account.username })),
    setActiveAccount(account) {
      application.setActiveAccount(account ? accountInfo(account.username) : null);
    },
    loginRedirect: (request) => application.loginRedirect({ scopes: request.scopes }),
    logoutRedirect: () => {
      const account = application.getActiveAccount() ?? undefined;
      return application.logoutRedirect(account ? { account } : {});
    },
    acquireTokenSilent: (request) =>
      application.acquireTokenSilent({
        scopes: request.scopes,
        account: accountInfo(request.account.username),
        forceRefresh: request.forceRefresh,
      }),
    acquireTokenRedirect: (request) =>
      application.acquireTokenRedirect({
        scopes: request.scopes,
        account: accountInfo(request.account.username),
      }),
  };
}

let browserClient: EntraTokenClient | null = null;
let browserAccount: EntraAccount | null = null;
let browserConfig: EntraConfig | null = null;

export async function startBrowserEntra(config: EntraConfig): Promise<EntraAccount | null> {
  browserConfig = config;
  browserClient = createMsalTokenClient(config, currentRedirectUri());
  setUnauthenticatedHandler(() => {
    void browserEntraSignIn();
  });
  browserAccount = await establishEntraSession(browserClient, config.apiScope);
  return browserAccount;
}

export function browserEntraAccount(): EntraAccount | null {
  return browserAccount;
}

export async function browserEntraSignIn(): Promise<void> {
  if (!browserClient || !browserConfig) {
    throw new Error('Entra is not ready.');
  }
  await browserClient.loginRedirect({ scopes: [browserConfig.apiScope] });
}

export async function browserEntraSignOut(): Promise<void> {
  rememberEntraAccessToken(null);
  setAccessTokenProvider(null);
  browserAccount = null;
  const client = browserClient;
  browserClient = null;
  if (client) await client.logoutRedirect();
}
