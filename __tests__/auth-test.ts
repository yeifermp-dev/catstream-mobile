import { applyAuthHeaders, getAuthHeaders, rememberAccessSession } from '../src/api/auth';

describe('auth headers', () => {
  afterEach(() => {
    rememberAccessSession(null);
  });

  it('returns no headers until sign-in', () => {
    expect(getAuthHeaders()).toEqual({});
  });

  it('sends the Access token as a bearer token', () => {
    rememberAccessSession({
      accessToken: 'oauth-test-token',
      refreshToken: null,
      expiresAt: null,
      tokenEndpoint: 'https://api.example.com/oauth/token',
      clientId: 'public-client',
      resource: 'https://api.example.com',
    });
    expect(getAuthHeaders()).toEqual({ Authorization: 'Bearer oauth-test-token' });
  });

  it('copies auth headers onto a video request', () => {
    const xhr = { setRequestHeader: jest.fn() };
    applyAuthHeaders(xhr, { 'cf-access-token': 'test-token' });
    expect(xhr.setRequestHeader).toHaveBeenCalledWith('cf-access-token', 'test-token');
  });

  it('uses getAuthHeaders when a caller does not pass headers', () => {
    const xhr = { setRequestHeader: jest.fn() };
    applyAuthHeaders(xhr);
    expect(xhr.setRequestHeader).not.toHaveBeenCalled();
  });
});
