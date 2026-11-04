export const ACCESS_REDIRECT_URI = 'catstream://oauth';

export interface OAuthServerMetadata {
  authorization_endpoint: string;
  token_endpoint: string;
  registration_endpoint: string;
}

export interface AccessSession {
  accessToken: string;
  refreshToken: string | null;
  expiresAt: number | null;
  tokenEndpoint: string;
  clientId: string;
  resource: string;
}

export interface PkcePair {
  verifier: string;
  challenge: string;
}

export function registrationBody(redirectUri: string): Record<string, unknown> {
  return {
    client_name: 'Catstream',
    redirect_uris: [redirectUri],
    grant_types: ['authorization_code', 'refresh_token'],
    response_types: ['code'],
    token_endpoint_auth_method: 'none',
  };
}

export function authorizationUrl(input: {
  authorizationEndpoint: string;
  clientId: string;
  redirectUri: string;
  codeChallenge: string;
  resource: string;
}): string {
  const url = new URL(input.authorizationEndpoint);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('client_id', input.clientId);
  url.searchParams.set('redirect_uri', input.redirectUri);
  url.searchParams.set('code_challenge', input.codeChallenge);
  url.searchParams.set('code_challenge_method', 'S256');
  url.searchParams.set('resource', input.resource);
  return url.toString();
}

export function authorizationCodeBody(input: {
  code: string;
  clientId: string;
  redirectUri: string;
  verifier: string;
  resource: string;
}): string {
  return new URLSearchParams({
    grant_type: 'authorization_code',
    code: input.code,
    client_id: input.clientId,
    redirect_uri: input.redirectUri,
    code_verifier: input.verifier,
    resource: input.resource,
  }).toString();
}

export function refreshTokenBody(input: { refreshToken: string; clientId: string; resource: string }): string {
  return new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: input.refreshToken,
    client_id: input.clientId,
    resource: input.resource,
  }).toString();
}

export function codeFromRedirect(redirectedUrl: string): string {
  const url = new URL(redirectedUrl);
  const code = url.searchParams.get('code');
  if (!code) {
    throw new Error('Access sign-in did not return a code');
  }
  return code;
}

interface TokenPayload {
  access_token?: unknown;
  refresh_token?: unknown;
  expires_in?: unknown;
}

export function sessionFromTokenResponse(input: {
  payload: TokenPayload;
  tokenEndpoint: string;
  clientId: string;
  resource: string;
  now: number;
  previousRefreshToken?: string | null;
}): AccessSession {
  if (typeof input.payload.access_token !== 'string' || input.payload.access_token.length === 0) {
    throw new Error('Access sign-in did not return an access token');
  }
  const refreshToken =
    typeof input.payload.refresh_token === 'string'
      ? input.payload.refresh_token
      : (input.previousRefreshToken ?? null);
  const expiresIn = typeof input.payload.expires_in === 'number' ? input.payload.expires_in : null;
  return {
    accessToken: input.payload.access_token,
    refreshToken,
    expiresAt: expiresIn == null ? null : input.now + expiresIn * 1000,
    tokenEndpoint: input.tokenEndpoint,
    clientId: input.clientId,
    resource: input.resource,
  };
}

export interface AccessPromptResult {
  type: 'success' | 'cancel' | 'dismiss' | 'error';
  url?: string;
}

export async function signInWithAccess(deps: {
  apiBaseUrl: string;
  redirectUri?: string;
  pkce: PkcePair;
  fetchImpl?: typeof fetch;
  prompt: (url: string) => Promise<AccessPromptResult>;
  existingClientId?: string | null;
  now?: number;
}): Promise<AccessSession> {
  const apiBaseUrl = deps.apiBaseUrl.replace(/\/$/, '');
  if (!apiBaseUrl) {
    throw new Error('API base URL not configured');
  }
  const redirectUri = deps.redirectUri ?? ACCESS_REDIRECT_URI;
  const fetchImpl = deps.fetchImpl ?? fetch;
  const now = deps.now ?? Date.now();
  const metadata = await readJson<OAuthServerMetadata>(
    fetchImpl,
    `${apiBaseUrl}/.well-known/oauth-authorization-server`,
  );
  const clientId =
    deps.existingClientId ??
    (
      await sendJson<OAuthClientRegistration>(fetchImpl, metadata.registration_endpoint, {
        method: 'POST',
        body: registrationBody(redirectUri),
      })
    ).client_id;
  if (!clientId) {
    throw new Error('Access sign-in did not return a client id');
  }

  const started = await deps.prompt(
    authorizationUrl({
      authorizationEndpoint: metadata.authorization_endpoint,
      clientId,
      redirectUri,
      codeChallenge: deps.pkce.challenge,
      resource: apiBaseUrl,
    }),
  );
  if (started.type !== 'success' || !started.url) {
    throw new Error('Access sign-in was cancelled');
  }

  const payload = await sendForm<TokenPayload>(fetchImpl, metadata.token_endpoint, authorizationCodeBody({
    code: codeFromRedirect(started.url),
    clientId,
    redirectUri,
    verifier: deps.pkce.verifier,
    resource: apiBaseUrl,
  }));
  return sessionFromTokenResponse({
    payload,
    tokenEndpoint: metadata.token_endpoint,
    clientId,
    resource: apiBaseUrl,
    now,
  });
}

export async function refreshAccessSession(
  session: AccessSession,
  fetchImpl: typeof fetch,
  now: number,
): Promise<AccessSession> {
  if (!session.refreshToken) {
    throw new Error('Access session cannot be refreshed');
  }
  const payload = await sendForm<TokenPayload>(
    fetchImpl,
    session.tokenEndpoint,
    refreshTokenBody({
      refreshToken: session.refreshToken,
      clientId: session.clientId,
      resource: session.resource,
    }),
  );
  return sessionFromTokenResponse({
    payload,
    tokenEndpoint: session.tokenEndpoint,
    clientId: session.clientId,
    resource: session.resource,
    now,
    previousRefreshToken: session.refreshToken,
  });
}

export function sessionNeedsRefresh(session: AccessSession | null, now: number): boolean {
  if (!session?.refreshToken || session.expiresAt == null) return false;
  return now >= session.expiresAt - 60_000;
}

interface OAuthClientRegistration {
  client_id?: string;
}

async function readJson<T>(fetchImpl: typeof fetch, url: string): Promise<T> {
  const response = await fetchImpl(url, { headers: { Accept: 'application/json' } });
  if (!response.ok) {
    throw new Error(`Access discovery failed (${response.status})`);
  }
  return (await response.json()) as T;
}

async function sendJson<T>(
  fetchImpl: typeof fetch,
  url: string,
  init: { method: string; body: unknown },
): Promise<T> {
  const response = await fetchImpl(url, {
    method: init.method,
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify(init.body),
  });
  if (!response.ok) {
    throw new Error(`Access registration failed (${response.status})`);
  }
  return (await response.json()) as T;
}

async function sendForm<T>(fetchImpl: typeof fetch, url: string, body: string): Promise<T> {
  const response = await fetchImpl(url, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body,
  });
  if (!response.ok) {
    throw new Error(`Access token request failed (${response.status})`);
  }
  return (await response.json()) as T;
}
