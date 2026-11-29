import { ApiPath, correctionPath, eventPath, pushTokenPath, snapshotPath } from '../src/api/paths';

describe('API paths', () => {
  it('encodes event and push token segments', () => {
    expect(eventPath('a/b')).toBe(`${ApiPath.events}/a%2Fb`);
    expect(correctionPath('a/b')).toBe(`${ApiPath.events}/a%2Fb/correction`);
    expect(snapshotPath('a/b')).toBe(`${ApiPath.events}/a%2Fb/snapshot`);
    expect(pushTokenPath('tok/en')).toBe(`${ApiPath.pushTokens}/tok%2Fen`);
  });
});
