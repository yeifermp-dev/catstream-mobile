import { applyAuthHeaders, getAuthHeaders } from '../src/api/auth';

describe('auth headers', () => {
  it('returns no headers until login is wired', () => {
    expect(getAuthHeaders()).toEqual({});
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
