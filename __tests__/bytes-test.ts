import { encodeBase64 } from '../src/api/bytes';

describe('encodeBase64', () => {
  it('encodes complete and padded groups', () => {
    expect(encodeBase64(Uint8Array.from([]))).toBe('');
    expect(encodeBase64(Uint8Array.from([0x66]))).toBe('Zg==');
    expect(encodeBase64(Uint8Array.from([0x66, 0x6f]))).toBe('Zm8=');
    expect(encodeBase64(Uint8Array.from([0x66, 0x6f, 0x6f]))).toBe('Zm9v');
    expect(encodeBase64(Uint8Array.from([0, 1, 2]))).toBe('AAEC');
    expect(encodeBase64(Uint8Array.from([255]))).toBe('/w==');
  });
});
