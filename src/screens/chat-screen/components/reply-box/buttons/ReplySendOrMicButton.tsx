import React, { useEffect, useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Icon } from '@/components-next/common';
import { useAppSelector } from '@/hooks';
import i18n from '@/i18n';
import { selectIsPrivateMessage } from '@/store/conversation/sendMessageSlice';
import { LockIcon, PaperPlaneIcon, VoiceNote } from '@/svg-icons';
import { useTailwind } from '@/theme/useTailwind';
import { useScaleAnimation } from '@/utils';

import {
  HOLD_DELAY_MS,
  type HoldOutcome,
  resolveHoldGesture,
} from '../../audio-recorder/holdToRecord';
import { COMPOSER_BUTTON_SIZE, COMPOSER_GAP, COMPOSER_TIMING } from '../composerMotion';

const HIT_SLOP = { top: 4, bottom: 4, left: 2, right: 4 };
const ICON_SIZE = 22;
const LOCK_ICON_SIZE = 18;
const HIDDEN_SCALE = 0.4;
const ON_GREEN = '#0C0C0C';
const ON_NOTE = 'white';

type ReplySendOrMicButtonProps = {
  showSend: boolean;
  showMic: boolean;
  onSend: () => void;
  onMic: () => void;
  isHolding: boolean;
  holdOffset: SharedValue<number>;
  onHoldStart: () => void;
  onHoldLock: () => void;
  onHoldEnd: (outcome: HoldOutcome) => void;
};

export const ReplySendOrMicButton = ({
  showSend,
  showMic,
  onSend,
  onMic,
  isHolding,
  holdOffset,
  onHoldStart,
  onHoldLock,
  onHoldEnd,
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

  const holdActive = useSharedValue(false);
  const holdEnabled = showMic && !showSend;
  const holdGesture = useMemo(
    () =>
      Gesture.Pan()
        .enabled(holdEnabled)
        .maxPointers(1)
        .activateAfterLongPress(HOLD_DELAY_MS)
        .shouldCancelWhenOutside(false)
        .onStart(() => {
          holdActive.value = true;
          holdOffset.value = 0;
          scheduleOnRN(onHoldStart);
        })
        .onUpdate(event => {
          if (!holdActive.value) return;
          holdOffset.value = Math.min(0, event.translationX);
          const gesture = resolveHoldGesture(event.translationX, event.translationY);
          if (gesture === 'hold') return;
          holdActive.value = false;
          if (gesture === 'lock') scheduleOnRN(onHoldLock);
          else scheduleOnRN(onHoldEnd, 'cancel');
        })
        .onFinalize((_event, success) => {
          if (!holdActive.value) return;
          holdActive.value = false;
          scheduleOnRN(onHoldEnd, success ? 'send' : 'cancel');
        }),
    [holdActive, holdEnabled, holdOffset, onHoldEnd, onHoldLock, onHoldStart],
  );

  if (!showMic && !showSend) return null;

  const ink = isPrivateMessage ? ON_NOTE : ON_GREEN;

  return (
    <GestureDetector gesture={holdGesture}>
      <View style={styles.button}>
        {isHolding ? (
          <View
            pointerEvents="none"
            testID="reply-mic-lock"
            style={[
              tailwind.style(
                'items-center justify-center rounded-full border-[0.5px] border-blackA-A6 bg-white',
              ),
              styles.lock,
            ]}>
            <Icon
              icon={<LockIcon fill={tailwind.color('text-gray-950')} />}
              size={LOCK_ICON_SIZE}
            />
          </View>
        ) : null}
        <Pressable
          testID={showSend ? 'reply-send' : 'reply-mic'}
          accessibilityRole="button"
          accessibilityLabel={i18n.t(
            showSend ? 'CONVERSATION.COMPOSE.SEND' : 'CONVERSATION.VOICE_NOTE.START',
          )}
          hitSlop={HIT_SLOP}
          onPress={showSend ? onSend : onMic}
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
      </View>
    </GestureDetector>
  );
};

const styles = StyleSheet.create({
  button: { marginLeft: COMPOSER_GAP },
  lock: {
    position: 'absolute',
    bottom: COMPOSER_BUTTON_SIZE + COMPOSER_GAP,
    height: COMPOSER_BUTTON_SIZE,
    width: COMPOSER_BUTTON_SIZE,
  },
  centered: { alignItems: 'center', justifyContent: 'center' },
});
