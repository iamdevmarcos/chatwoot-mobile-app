import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useIsInDetailPane } from '@/navigation/split/SplitViewContext';
import { useSideTabBarLayout } from '@/utils';

export const CHAT_HEADER_HEIGHT = 56;

export const useFloatingHeaderInset = () => {
  const { top } = useSafeAreaInsets();
  const isInDetailPane = useIsInDetailPane();
  const sideTabBar = useSideTabBarLayout();
  return isInDetailPane || sideTabBar ? 0 : top + CHAT_HEADER_HEIGHT;
};
