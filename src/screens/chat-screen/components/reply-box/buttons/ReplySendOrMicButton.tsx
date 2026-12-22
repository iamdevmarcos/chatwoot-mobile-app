import React, { useEffect } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { Icon } from '@/components-next/common';
import { useAppSelector } from '@/hooks';
import i18n from '@/i18n';
import { selectIsPrivateMessage } from '@/store/conversation/sendMessageSlice';
import { PaperPlaneIcon, VoiceNote } from '@/svg-icons';
import { useTailwind } from '@/theme/useTailwind';
import { useScaleAnimation } from '@/utils';

import { COMPOSER_GAP, COMPOSER_TIMING } from '../composerMotion';

const HIT_SLOP = { top: 4, bottom: 4, left: 2, right: 4 };
const ICON_SIZE = 22;
const HIDDEN_SCALE = 0.4;
const ON_GREEN = '#0C0C0C';
const ON_NOTE = 'white';

type ReplySendOrMicButtonProps = {
  showSend: boolean;
  showMic: boolean;
  onSend: () => void;
  onMic: () => void;
};

export const ReplySendOrMicButton = ({
  showSend,
  showMic,
  onSend,
  onMic,
}: ReplySendOrMicButtonProps) => {
  const tailwind = useTailwind();
  const isPrivateMessage = useAppSelector(selectIsPrivateMessage);
  const { animatedStyle, handlers } = useScaleAnimation();
  const progress = useSharedValue(showSend ? 1 : 0);

  useEffect(() => {
    progress.value = withTiming(showSend ? 1 : 0, COMPOSER_TIMING);
  }, [showSend, progress]);

  const sendStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ scale: HIDDEN_SCALE + progress.value * (1 - HIDDEN_SCALE) }],
  }));
  const micStyle = useAnimatedStyle(() => ({
    opacity: 1 - progress.value,
    transform: [{ scale: 1 - progress.value * (1 - HIDDEN_SCALE) }],
  }));

  if (!showMic && !showSend) return null;

  const ink = isPrivateMessage ? ON_NOTE : ON_GREEN;

  return (
    <Pressable
      testID={showSend ? 'reply-send' : 'reply-mic'}
      accessibilityRole="button"
      accessibilityLabel={i18n.t(
        showSend ? 'CONVERSATION.COMPOSE.SEND' : 'CONVERSATION.VOICE_NOTE.START',
      )}
      hitSlop={HIT_SLOP}
      onPress={showSend ? onSend : onMic}
      style={styles.button}
      {...handlers}>
      <Animated.View
        style={[
          tailwind.style(
            'h-10 w-10 rounded-full',
            isPrivateMessage ? 'bg-amber-700' : 'bg-[#70F250]',
          ),
          animatedStyle,
        ]}>
        <Animated.View style={[StyleSheet.absoluteFill, styles.centered, micStyle]}>
          <Icon icon={<VoiceNote stroke={ink} strokeOpacity={1} />} size={ICON_SIZE} />
        </Animated.View>
        <Animated.View style={[StyleSheet.absoluteFill, styles.centered, sendStyle]}>
          <Icon icon={<PaperPlaneIcon fill={ink} />} size={ICON_SIZE} />
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  button: { marginLeft: COMPOSER_GAP },
  centered: { alignItems: 'center', justifyContent: 'center' },
});
