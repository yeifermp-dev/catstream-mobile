import { EAS_PROJECT_ID, easProjectIdFromEnv } from '../src/notifications/easProjectId';

describe('EAS project id', () => {
  it('uses a non-empty env value', () => {
    expect(easProjectIdFromEnv(' project-id-placeholder ')).toBe('project-id-placeholder');
  });

  it('falls back when the env value is missing or blank', () => {
    expect(easProjectIdFromEnv(undefined)).toBe(EAS_PROJECT_ID);
    expect(easProjectIdFromEnv('')).toBe(EAS_PROJECT_ID);
    expect(easProjectIdFromEnv('   ')).toBe(EAS_PROJECT_ID);
  });
});
