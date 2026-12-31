import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import i18n from '@/i18n';
import { useChatsPalette } from '@/screens/chats/chatsPalette';
import { READ_COLOR, RESOLVE_COLOR } from '@/screens/chats/ConversationSwipe';

import type { GestureDemoKind } from './guidedTour';

const ROW_HEIGHT = 60;
const ROW_RADIUS = 14;
const AVATAR_SIZE = 32;
const SWIPE_DISTANCE = 104;
const FINGER_SIZE = 28;
const PRESSED_SCALE = 0.97;
const START_DELAY_MS = 500;
const MOVE_MS = 700;
const HOLD_MS = 900;
const WHITE = '#FFFFFF';
const FINGER_COLOR = 'rgba(112, 242, 80, 0.72)';

const DEMOS = {
  'swipe-right': {
    label: 'CONVERSATION.SWIPE.UNREAD',
    color: READ_COLOR,
    distance: SWIPE_DISTANCE,
  },
  'swipe-left': {
    label: 'CONVERSATION.SWIPE.RESOLVE',
    color: RESOLVE_COLOR,
    distance: -SWIPE_DISTANCE,
  },
  'long-press': null,
} as const;

export function GestureDemo({ kind }: { kind: GestureDemoKind }) {
  const palette = useChatsPalette();
  const progress = useSharedValue(0);
  const swipe = DEMOS[kind];
  const distance = swipe?.distance ?? 0;
  const pressedScale = swipe ? 1 : PRESSED_SCALE;

  useEffect(() => {
    const timing = { duration: MOVE_MS, easing: Easing.inOut(Easing.cubic) };
    progress.value = withRepeat(
      withSequence(
        withDelay(START_DELAY_MS, withTiming(1, timing)),
        withDelay(HOLD_MS, withTiming(0, timing)),
      ),
      -1,
    );
  }, [progress]);

  const rowStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: progress.value * distance },
      { scale: interpolate(progress.value, [0, 1], [1, pressedScale]) },
    ],
  }));

  const fingerStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 0.2, 1], [0, 1, 1]),
    transform: [
      { translateX: progress.value * distance },
      { scale: interpolate(progress.value, [0, 1], [1.4, 1]) },
    ],
  }));

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.frame,
        {
          backgroundColor: swipe?.color ?? palette.field,
          alignItems: distance > 0 ? 'flex-start' : 'flex-end',
        },
      ]}>
      {swipe ? (
        <Text numberOfLines={1} maxFontSizeMultiplier={1} style={styles.label}>
          {i18n.t(swipe.label)}
        </Text>
      ) : null}
      <Animated.View style={[styles.row, { backgroundColor: palette.field }, rowStyle]}>
        <View style={[styles.avatar, { backgroundColor: palette.handle }]} />
        <View style={styles.lines}>
          <View style={[styles.line, styles.title, { backgroundColor: palette.handle }]} />
          <View style={[styles.line, { backgroundColor: palette.handle }]} />
        </View>
      </Animated.View>
      <Animated.View style={[styles.finger, fingerStyle]} />
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    height: ROW_HEIGHT,
    borderRadius: ROW_RADIUS,
    overflow: 'hidden',
    justifyContent: 'center',
  },
  label: {
    width: SWIPE_DISTANCE,
    textAlign: 'center',
    color: WHITE,
    fontSize: 13,
    fontFamily: 'Inter-600-20',
  },
  row: {
    ...StyleSheet.absoluteFill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
  },
  avatar: { width: AVATAR_SIZE, height: AVATAR_SIZE, borderRadius: AVATAR_SIZE / 2 },
  lines: { flex: 1, gap: 8 },
  line: { height: 8, borderRadius: 4 },
  title: { width: '45%' },
  finger: {
    position: 'absolute',
    alignSelf: 'center',
    width: FINGER_SIZE,
    height: FINGER_SIZE,
    borderRadius: FINGER_SIZE / 2,
    backgroundColor: FINGER_COLOR,
  },
});
