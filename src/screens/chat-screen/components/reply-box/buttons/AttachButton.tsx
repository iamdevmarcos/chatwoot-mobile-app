import React, { useEffect } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { Icon } from '@/components-next/common';
import i18n from '@/i18n';
import { AddIcon, KeyboardIcon } from '@/svg-icons';
import { useTailwind } from '@/theme/useTailwind';
import { useScaleAnimation } from '@/utils';

import { COMPOSER_GAP, COMPOSER_TIMING } from '../composerMotion';
import { ReplyGlassCircle } from './ReplyGlassCircle';

const HIT_SLOP = { top: 4, bottom: 4, left: 4, right: 2 };
const ICON_SIZE = 24;
const OPEN_ROTATION = 90;

type AttachButtonProps = {
  open: boolean;
  onPress: () => void;
};

export const AttachButton = ({ open, onPress }: AttachButtonProps) => {
  const tailwind = useTailwind();
  const { animatedStyle, handlers } = useScaleAnimation();
  const progress = useSharedValue(open ? 1 : 0);
  const ink = tailwind.color('text-gray-950');

  useEffect(() => {
    progress.value = withTiming(open ? 1 : 0, COMPOSER_TIMING);
  }, [open, progress]);

  const plusStyle = useAnimatedStyle(() => ({
    opacity: 1 - progress.value,
    transform: [{ rotate: `${progress.value * OPEN_ROTATION}deg` }],
  }));
  const keyboardStyle = useAnimatedStyle(() => ({ opacity: progress.value }));

  return (
    <Pressable
      testID="reply-attach"
      accessibilityRole="button"
      accessibilityState={{ expanded: open }}
      accessibilityLabel={i18n.t(
        open ? 'CONVERSATION_ATTACHMENT.SHOW_KEYBOARD' : 'CONVERSATION_ATTACHMENT.OPEN',
      )}
      hitSlop={HIT_SLOP}
      onPress={onPress}
      style={styles.button}
      {...handlers}>
      <Animated.View style={animatedStyle}>
        <ReplyGlassCircle>
          <Animated.View style={plusStyle}>
            <Icon icon={<AddIcon stroke={ink} strokeOpacity={1} />} size={ICON_SIZE} />
          </Animated.View>
          <Animated.View style={[StyleSheet.absoluteFill, styles.centered, keyboardStyle]}>
            <Icon icon={<KeyboardIcon stroke={ink} />} size={ICON_SIZE} />
          </Animated.View>
        </ReplyGlassCircle>
      </Animated.View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  button: { marginRight: COMPOSER_GAP },
  centered: { alignItems: 'center', justifyContent: 'center' },
});
