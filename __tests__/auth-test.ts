import { applyAuthHeaders, getAuthHeaders, rememberEntraAccessToken } from '../src/api/auth';

describe('auth headers', () => {
  afterEach(() => {
    rememberEntraAccessToken(null);
  });

  it('returns no headers until an Entra token is cached', () => {
    expect(getAuthHeaders()).toEqual({});
  });

  it('sends the Entra access token as a bearer token', () => {
    rememberEntraAccessToken('entra-test-token');
    expect(getAuthHeaders()).toEqual({ Authorization: 'Bearer entra-test-token' });
  });

  it('copies auth headers onto a video request', () => {
    const xhr = { setRequestHeader: jest.fn() };
    applyAuthHeaders(xhr, { Authorization: 'Bearer entra-test-token' });
    expect(xhr.setRequestHeader).toHaveBeenCalledWith('Authorization', 'Bearer entra-test-token');
  });

  it('uses getAuthHeaders when a caller does not pass headers', () => {
    const xhr = { setRequestHeader: jest.fn() };
    applyAuthHeaders(xhr);
    expect(xhr.setRequestHeader).not.toHaveBeenCalled();
  });
});
