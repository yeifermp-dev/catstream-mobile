import { createFixtureApi, filterEvents, fixtureCameras, fixtureEvents } from '../src/api/fixtures';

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

  it('keeps a submitted correction on that fixture client only', async () => {
    const eventId = fixtureEvents.find((event) => event.hasSnapshot)?.id;
    if (typeof eventId !== 'string') {
      throw new Error('Fixture event id must be a string.');
    }

    const api = createFixtureApi();
    const other = createFixtureApi();
    const before = await api.getEvent(eventId);
    const saved = await api.putEventCorrection(eventId, { label: 'label-c' });

    expect(saved).toEqual({
      label: 'label-c',
      status: 'labeled',
      updatedAt: '2026-11-04T18:00:00.000Z',
    });
    expect((await api.getEvent(eventId)).correction).toEqual(saved);
    expect((await api.getEvents()).find((event) => event.id === eventId)?.correction).toEqual(saved);
    expect((await other.getEvent(eventId)).correction).toEqual(before.correction);
  });

  it('deletes events on that fixture client only', async () => {
    const api = createFixtureApi();
    const other = createFixtureApi();
    const id = fixtureEvents[0]?.id;
    if (typeof id !== 'string') throw new Error('Fixture event id must be a string.');
    const before = (await other.getEvents()).length;
    await api.deleteEvent(id);
    await expect(api.getEvent(id)).rejects.toMatchObject({ status: 404 });
    const removed = await api.deleteAllEvents();
    expect(removed.deleted).toBe(before - 1);
    expect(await api.getEvents()).toEqual([]);
    expect((await other.getEvents()).length).toBe(before);
  });

  it('uses placeholder cat names', () => {
    const names = fixtureEvents.map((event) => event.cat).filter((cat): cat is string => cat != null);
    expect(names).toEqual(expect.arrayContaining(['cat-a', 'cat-b']));
    expect(names.every((name) => name.startsWith('cat-'))).toBe(true);
  });
});
