import { rememberEntraAccessToken } from '../src/api/auth';
import { getAccessToken, setAccessTokenProvider } from '../src/auth/apiToken';
import {
  acquireEntraAccessToken,
  buildEntraMsalConfig,
  ENTRA_CACHE_LOCATION,
  establishEntraSession,
  type EntraTokenClient,
} from '../src/auth/entraWeb';
import type { EntraConfig } from '../src/api/entraConfig';

const config: EntraConfig = {
  tenantId: 'tenant-placeholder',
  clientId: 'client-placeholder',
  apiScope: 'api://app-id/CatStream.Access',
};

function client(overrides: Partial<EntraTokenClient> = {}): EntraTokenClient {
  return {
    initialize: jest.fn(async () => undefined),
    handleRedirectPromise: jest.fn(async () => null),
    getAllAccounts: jest.fn(() => []),
    setActiveAccount: jest.fn(),
    loginRedirect: jest.fn(async () => undefined),
    logoutRedirect: jest.fn(async () => undefined),
    acquireTokenSilent: jest.fn(async () => ({ accessToken: 'access-token-placeholder' })),
    acquireTokenRedirect: jest.fn(async () => undefined),
    ...overrides,
  };
}

describe('Entra session', () => {
  afterEach(() => {
    rememberEntraAccessToken(null);
    setAccessTokenProvider(null);
  });

  it('caches the MSAL application in sessionStorage and uses the page origin', () => {
    expect(buildEntraMsalConfig(config, 'http://localhost:8081')).toEqual({
      auth: {
        clientId: 'client-placeholder',
        authority: 'https://login.microsoftonline.com/tenant-placeholder',
        redirectUri: 'http://localhost:8081',
      },
      cache: { cacheLocation: ENTRA_CACHE_LOCATION },
    });
    expect(ENTRA_CACHE_LOCATION).toBe('sessionStorage');
  });

  it('acquires a silent token and falls back to redirect when interaction is required', async () => {
    const silent = client();
    await expect(acquireEntraAccessToken(silent, { username: 'signed-in-user' }, config.apiScope, false)).resolves.toBe(
      'access-token-placeholder',
    );

    const redirect = client({
      acquireTokenSilent: jest.fn(async () => {
        throw { name: 'InteractionRequiredAuthError', errorCode: 'interaction_required' };
      }),
    });
    await expect(
      acquireEntraAccessToken(redirect, { username: 'signed-in-user' }, config.apiScope, true),
    ).resolves.toBeNull();
    expect(redirect.acquireTokenRedirect).toHaveBeenCalledWith({
      scopes: [config.apiScope],
      account: { username: 'signed-in-user' },
    });
  });

  it('does not install a token provider when nobody is signed in', async () => {
    const unsigned = client();
    await expect(establishEntraSession(unsigned, config.apiScope)).resolves.toBeNull();
    await expect(getAccessToken(false)).resolves.toBeNull();
  });

  it('stores the silent token for later API calls after redirect handling', async () => {
    const signed = client({
      handleRedirectPromise: jest.fn(async () => ({ account: { username: 'signed-in-user' } })),
    });
    await expect(establishEntraSession(signed, config.apiScope)).resolves.toEqual({
      username: 'signed-in-user',
    });
    expect(signed.handleRedirectPromise).toHaveBeenCalled();
    await expect(getAccessToken(true)).resolves.toBe('access-token-placeholder');
  });
});
