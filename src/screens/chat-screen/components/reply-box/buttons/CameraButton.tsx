import React from 'react';
import { Pressable, type PressableProps } from 'react-native';
import Animated from 'react-native-reanimated';

import { Icon } from '@/components-next/common';
import i18n from '@/i18n';
import { CameraIcon } from '@/svg-icons';
import { useTailwind } from '@/theme/useTailwind';
import { useScaleAnimation } from '@/utils';

import { ReplyGlassCircle } from './ReplyGlassCircle';

const HIT_SLOP = { top: 4, bottom: 4, left: 2, right: 2 };

export const CameraButton = ({ glass = false, ...props }: PressableProps & { glass?: boolean }) => {
  const tailwind = useTailwind();
  const { animatedStyle, handlers } = useScaleAnimation();
  const icon = <CameraIcon stroke={tailwind.color('text-gray-950')} />;

  return (
    <Pressable
      testID="reply-camera"
      accessibilityRole="button"
      accessibilityLabel={i18n.t('CAMERA_CAPTURE.OPEN')}
      hitSlop={HIT_SLOP}
      {...props}
      {...handlers}>
      <Animated.View
        style={[
          tailwind.style(glass ? '' : 'items-center justify-center h-10 w-10'),
          animatedStyle,
        ]}>
        {glass ? (
          <ReplyGlassCircle>
            <Icon icon={icon} size={20} />
          </ReplyGlassCircle>
        ) : (
          <Icon icon={icon} size={22} />
        )}
      </Animated.View>
    </Pressable>
  );
};
