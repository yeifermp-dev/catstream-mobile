import { configuredBaseUrl } from '../src/config/apiBase';

describe('configured API base URL', () => {
  it('treats an empty env value as unset even when extra still has the example origin', () => {
    expect(configuredBaseUrl('', 'https://api.example.com')).toBe('');
    expect(configuredBaseUrl('   ', undefined)).toBe('');
  });

  it('treats a missing env and empty extra as unset', () => {
    expect(configuredBaseUrl(undefined, undefined)).toBe('');
    expect(configuredBaseUrl(undefined, '')).toBe('');
  });

  it('uses a non-empty env value and strips a trailing slash', () => {
    expect(configuredBaseUrl('https://api.example.com/', undefined)).toBe('https://api.example.com');
  });

  it('uses extra only when the env value is unset', () => {
    expect(configuredBaseUrl(undefined, 'https://api.example.com')).toBe('https://api.example.com');
  });
});