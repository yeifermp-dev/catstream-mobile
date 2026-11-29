import { RefreshControl } from 'react-native';

import { colors } from '../theme';

export function ListRefreshControl({
  refreshing,
  onRefresh,
}: {
  refreshing: boolean;
  onRefresh: () => void;
}) {
  return (
    <RefreshControl
      refreshing={refreshing}
      onRefresh={onRefresh}
      tintColor={colors.text}
      colors={[colors.food]}
    />
  );
}
