import { formatActivity, formatCameraKind, formatConfidence, formatWhen, todayInTimeZone } from '../src/api/format';

describe('formatters', () => {
  it('formats confidence as a percentage of a 0 to 1 fraction', () => {
    expect(formatConfidence(0.92)).toBe('92%');
    expect(formatConfidence(1)).toBe('100%');
    expect(formatConfidence(0)).toBe('0%');
    expect(formatConfidence(null)).toBe('—');
  });

  it('labels known activities and keeps unknown ones', () => {
    expect(formatActivity('eating')).toBe('Eating');
    expect(formatActivity('drinking')).toBe('Drinking');
    expect(formatActivity('present')).toBe('Presence');
    expect(formatActivity('visiting')).toBe('visiting');
  });

  it('labels room and unknown camera kinds', () => {
    expect(formatCameraKind('food')).toBe('Food');
    expect(formatCameraKind('water')).toBe('Water');
    expect(formatCameraKind('room')).toBe('Room');
    expect(formatCameraKind('other')).toBe('Camera');
  });

  it('formats timestamps and leaves blanks', () => {
    expect(formatWhen(null)).toBe('—');
    expect(formatWhen('not-a-date')).toBe('—');
    expect(formatWhen('2026-11-04T15:10:00.000Z').length).toBeGreaterThan(0);
  });

  it('builds a calendar date in the requested time zone', () => {
    const instant = new Date('2026-11-04T23:30:00.000Z');
    expect(todayInTimeZone('UTC', instant)).toBe('2026-11-04');
    expect(todayInTimeZone('Pacific/Kiritimati', instant)).toBe('2026-11-05');
  });
});
