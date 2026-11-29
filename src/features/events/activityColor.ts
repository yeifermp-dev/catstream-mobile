import type { Activity } from '../../api/types';
import { colors } from '../../theme';

export const ACTIVITY_COLOR: Record<Activity, string> = {
  eating: colors.food,
  drinking: colors.water,
  present: colors.present,
  human: colors.danger,
  empty: colors.offline,
};

export function activityColor(activity: string): string {
  if (activity in ACTIVITY_COLOR) return ACTIVITY_COLOR[activity as Activity];
  return colors.muted;
}
