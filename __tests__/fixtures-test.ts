import { filterEvents, fixtureCameras, fixtureEvents } from '../src/api/fixtures';

describe('fixture events', () => {
  it('returns the newest page and treats before as exclusive', () => {
    const newest = [...fixtureEvents].sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0];
    const page = filterEvents(fixtureEvents, { limit: 1 });
    expect(page).toHaveLength(1);
    expect(page[0]?.id).toBe(newest.id);

    const older = filterEvents(fixtureEvents, { before: newest.startedAt });
    expect(older.find((event) => event.id === newest.id)).toBeUndefined();
    expect(older.every((event) => event.startedAt < newest.startedAt)).toBe(true);
  });

  it('filters by camera id', () => {
    const rows = filterEvents(fixtureEvents, { cameraId: 'cam2' });
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((event) => event.cameraId === 'cam2')).toBe(true);
  });

  it('includes the room camera and a presence event', () => {
    expect(fixtureCameras.find((camera) => camera.id === 'cam0')).toMatchObject({
      kind: 'room',
      name: 'Room view',
    });
    const rows = filterEvents(fixtureEvents, { cameraId: 'cam0' });
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((event) => event.activity === 'present')).toBe(true);
  });

  it('uses placeholder cat names', () => {
    const names = fixtureEvents.map((event) => event.cat).filter((cat): cat is string => cat != null);
    expect(names).toEqual(expect.arrayContaining(['cat-a', 'cat-b']));
    expect(names.every((name) => name.startsWith('cat-'))).toBe(true);
  });
});
