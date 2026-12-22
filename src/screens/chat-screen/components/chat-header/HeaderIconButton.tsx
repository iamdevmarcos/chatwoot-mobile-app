import React from 'react';
import { Pressable, View } from 'react-native';

import { Icon } from '@/components-next/common/icon';
import { useTailwind } from '@/theme/useTailwind';

import { HEADER_GLASS_SIZE } from './HeaderGlass';

type HeaderIconButtonProps = {
  icon: React.ReactElement;
  accessibilityLabel: string;
  onPress?: () => void;
};

export const HeaderIconButton = ({ icon, accessibilityLabel, onPress }: HeaderIconButtonProps) => {
  const tailwind = useTailwind();
  const Container = onPress ? Pressable : View;
  return (
    <Container
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={[
        tailwind.style('items-center justify-center'),
        { width: HEADER_GLASS_SIZE, height: HEADER_GLASS_SIZE },
      ]}>
      <Icon icon={icon} size={24} />
    </Container>
  );
};
