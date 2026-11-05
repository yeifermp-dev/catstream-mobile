import { rememberAccessSession } from '../src/api/auth';
import { getAuthHeaders } from '../src/api/auth';
import { signInWithAccess } from '../src/api/accessFlow';

function json(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as Response;
}

describe('Access sign-in', () => {
  afterEach(() => {
    rememberAccessSession(null);
  });

  it('uses PKCE without a client secret and stores a bearer token', async () => {
    const bodies: string[] = [];
    const fetchImpl = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith('/.well-known/oauth-authorization-server')) {
        return json({
          authorization_endpoint: 'https://api.example.com/oauth/authorize',
          token_endpoint: 'https://api.example.com/oauth/token',
          registration_endpoint: 'https://api.example.com/oauth/register',
        });
      }
      bodies.push(String(init?.body ?? ''));
      if (url.endsWith('/oauth/register')) {
        return json({ client_id: 'public-client' });
      }
      return json({
        access_token: 'oauth-test-token',
        refresh_token: 'oauth-refresh',
        expires_in: 900,
        token_type: 'bearer',
      });
    });
    let started = '';
    const session = await signInWithAccess({
      apiBaseUrl: 'https://api.example.com',
      pkce: { verifier: 'verifier-value', challenge: 'challenge-value' },
      fetchImpl: fetchImpl as unknown as typeof fetch,
      now: 1_000,
      prompt: async (url) => {
        started = url;
        return { type: 'success', url: 'catstream://oauth?code=one-time-code' };
      },
    });

    expect(started).toContain('code_challenge=challenge-value');
    expect(started).toContain('code_challenge_method=S256');
    expect(started).toContain('resource=https%3A%2F%2Fapi.example.com');
    expect(bodies.join('\n')).not.toContain('client_secret');
    expect(bodies.some((body) => body.includes('token_endpoint_auth_method'))).toBe(true);
    expect(bodies.some((body) => body.includes('code_verifier=verifier-value'))).toBe(true);
    expect(session.accessToken).toBe('oauth-test-token');
    expect(session.expiresAt).toBe(1_000 + 900_000);

    rememberAccessSession(session);
    expect(getAuthHeaders()).toEqual({ Authorization: 'Bearer oauth-test-token' });
  });
});
