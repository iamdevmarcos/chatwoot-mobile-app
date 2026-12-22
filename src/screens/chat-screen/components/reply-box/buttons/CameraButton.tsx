import React, { useEffect } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { Icon } from '@/components-next/common';
import i18n from '@/i18n';
import { CameraIcon } from '@/svg-icons';
import { useTailwind } from '@/theme/useTailwind';
import { useScaleAnimation } from '@/utils';

import { COMPOSER_BUTTON_SIZE, COMPOSER_GAP, COMPOSER_TIMING } from '../composerMotion';
import { ReplyGlassCircle } from './ReplyGlassCircle';

const HIT_SLOP = { top: 4, bottom: 4, left: 2, right: 2 };
const ICON_SIZE = 22;
const HIDDEN_SCALE = 0.6;

type CameraButtonProps = {
  visible: boolean;
  onPress: () => void;
};

export const CameraButton = ({ visible, onPress }: CameraButtonProps) => {
  const tailwind = useTailwind();
  const { animatedStyle, handlers } = useScaleAnimation();
  const shown = useSharedValue(visible ? 1 : 0);

  useEffect(() => {
    shown.value = withTiming(visible ? 1 : 0, COMPOSER_TIMING);
  }, [visible, shown]);

  const slotStyle = useAnimatedStyle(() => ({
    width: shown.value * COMPOSER_BUTTON_SIZE,
    marginLeft: shown.value * COMPOSER_GAP,
    opacity: shown.value,
    transform: [{ scale: HIDDEN_SCALE + shown.value * (1 - HIDDEN_SCALE) }],
  }));

  return (
    <Animated.View
      style={[styles.slot, slotStyle]}
      pointerEvents={visible ? 'auto' : 'none'}
      accessibilityElementsHidden={!visible}
      importantForAccessibility={visible ? 'auto' : 'no-hide-descendants'}>
      <Pressable
        testID="reply-camera"
        accessibilityRole="button"
        accessibilityLabel={i18n.t('CAMERA_CAPTURE.OPEN')}
        hitSlop={HIT_SLOP}
        disabled={!visible}
        onPress={onPress}
        {...handlers}>
        <Animated.View style={animatedStyle}>
          <ReplyGlassCircle>
            <Icon
              icon={<CameraIcon stroke={tailwind.color('text-gray-950')} strokeOpacity={1} />}
              size={ICON_SIZE}
            />
          </ReplyGlassCircle>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  slot: { height: COMPOSER_BUTTON_SIZE, alignItems: 'center' },
});
