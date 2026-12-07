import React, { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { COLOR_BRAND, COLOR_SIDEBAR, COLOR_SIDEBAR_ACCENT } from '@/theme/brandColors';

const DOT_COLORS = [COLOR_SIDEBAR_ACCENT, COLOR_BRAND, COLOR_SIDEBAR] as const;
const LOOP_MS = 900;
const STEP_MS = LOOP_MS / 3;

interface LoadingSymbolProps {
  reduceMotion: boolean;
}

export function LoadingSymbol({ reduceMotion }: LoadingSymbolProps) {
  const o0 = useSharedValue(0.35);
  const o1 = useSharedValue(0.35);
  const o2 = useSharedValue(0.35);

  useEffect(() => {
    if (reduceMotion) {
      o0.value = 1;
      o1.value = 1;
      o2.value = 1;
      return;
    }

    const pulse = (delay: number) =>
      withRepeat(
        withSequence(
          withDelay(delay, withTiming(1, { duration: STEP_MS / 2 })),
          withTiming(0.35, { duration: STEP_MS / 2 }),
          withTiming(0.35, { duration: LOOP_MS - STEP_MS }),
        ),
        -1,
        false,
      );

    o0.value = pulse(0);
    o1.value = pulse(STEP_MS);
    o2.value = pulse(STEP_MS * 2);

    return () => {
      cancelAnimation(o0);
      cancelAnimation(o1);
      cancelAnimation(o2);
    };
  }, [reduceMotion, o0, o1, o2]);

  const s0 = useAnimatedStyle(() => ({ opacity: o0.value }));
  const s1 = useAnimatedStyle(() => ({ opacity: o1.value }));
  const s2 = useAnimatedStyle(() => ({ opacity: o2.value }));

  const styles = [s0, s1, s2];

  return (
    <View
      accessibilityLabel="Entrando"
      accessibilityRole="progressbar"
      style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      {DOT_COLORS.map((color, index) => (
        <Animated.View
          key={color}
          style={[
            styles[index],
            {
              width: 8,
              height: 8,
              borderRadius: 4,
              backgroundColor: color,
            },
          ]}
        />
      ))}
    </View>
  );
}