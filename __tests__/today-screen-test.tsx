import { render, screen } from '@testing-library/react-native';

import { createFixtureApi } from '../src/api/fixtures';
import type { DailyQuery } from '../src/api/types';
import { TodayScreen } from '../src/screens/TodayScreen';

describe('TodayScreen', () => {
  it('renders cat names and counts from the response', async () => {
    let query: DailyQuery | undefined;
    const api = createFixtureApi();
    api.getDailyStats = async (next) => {
      query = next;
      return {
        date: next.date,
        timezone: next.tz,
        cats: [{ cat: 'cat-c', eating: 7, drinking: 1 }],
      };
    };

    await render(<TodayScreen api={api} />);

    expect(await screen.findByText('cat-c')).toBeTruthy();
    expect(screen.getByText('7')).toBeTruthy();
    expect(screen.getByText('1')).toBeTruthy();
    expect(screen.getByText('Eating')).toBeTruthy();
    expect(screen.getByText('Drinking')).toBeTruthy();
    expect(query?.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(query?.tz.length).toBeGreaterThan(0);
    expect(screen.getByText(`${query?.date} · ${query?.tz}`)).toBeTruthy();
  });
});
