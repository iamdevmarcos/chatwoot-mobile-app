import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { MASCOT_MAX_HEIGHT, MASCOT_RATIO, TOUR_MOVE_MS } from './guidedTour';
import type { MascotPlacement, MascotPose } from './guidedTour';

const WIDTH = MASCOT_MAX_HEIGHT * MASCOT_RATIO;
const BREATH_MS = 1100;
const BREATH_LIFT = 3;
const STRIDE_MS = 130;
const STRIDE_LIFT = 9;
const STRIDE_TILT = 5;
const MIN_RUN_DISTANCE = 24;

const POSES = [
  { pose: 'arms-crossed', source: require('@/assets/images/mascot/arms-crossed.webp') },
  { pose: 'running', source: require('@/assets/images/mascot/running.webp') },
  { pose: 'thumbs-up', source: require('@/assets/images/mascot/thumbs-up.webp') },
] as const;

const timing = { duration: TOUR_MOVE_MS, easing: Easing.inOut(Easing.cubic) };

export function TourMascot({
  placement,
  pose,
}: {
  placement: MascotPlacement | null;
  pose: MascotPose;
}) {
  const [trip, setTrip] = useState(0);
  const [finishedTrip, setFinishedTrip] = useState(0);
  const running = trip !== finishedTrip;
  const position = useRef<MascotPlacement | null>(null);
  const x = useSharedValue(-WIDTH);
  const feet = useSharedValue(0);
  const scale = useSharedValue(1);
  const opacity = useSharedValue(0);
  const breath = useSharedValue(0);
  const stride = useSharedValue(0);
  const { centerX, feetY, height } = placement ?? {};

  useEffect(() => {
    breath.value = withRepeat(
      withTiming(1, { duration: BREATH_MS, easing: Easing.inOut(Easing.quad) }),
      -1,
      true,
    );
  }, [breath]);

  useEffect(() => {
    if (centerX === undefined || feetY === undefined || height === undefined) {
      opacity.value = withTiming(0, timing);
      position.current = null;
      return;
    }

    const from = position.current;
    const nextScale = height / MASCOT_MAX_HEIGHT;
    position.current = { centerX, feetY, height };
    opacity.value = withTiming(1, timing);
    if (!from) {
      x.value = -WIDTH;
      feet.value = feetY;
      scale.value = nextScale;
    }
    x.value = withTiming(centerX - WIDTH / 2, timing);
    feet.value = withTiming(feetY, timing);
    scale.value = withTiming(nextScale, timing);

    const distance = from ? Math.hypot(centerX - from.centerX, feetY - from.feetY) : Infinity;
    if (distance >= MIN_RUN_DISTANCE) setTrip(current => current + 1);
  }, [centerX, feet, feetY, height, opacity, scale, x]);

  useEffect(() => {
    if (trip === 0) return undefined;
    stride.value = withRepeat(withTiming(1, { duration: STRIDE_MS }), -1, true);
    const timer = setTimeout(() => {
      setFinishedTrip(trip);
      stride.value = withTiming(0, { duration: STRIDE_MS });
    }, TOUR_MOVE_MS);
    return () => clearTimeout(timer);
  }, [stride, trip]);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [
      { translateX: x.value },
      {
        translateY:
          feet.value - MASCOT_MAX_HEIGHT - breath.value * BREATH_LIFT - stride.value * STRIDE_LIFT,
      },
      { rotate: `${stride.value * STRIDE_TILT}deg` },
      { scale: scale.value },
    ],
  }));

  const visiblePose = running ? 'running' : pose;

  return (
    <Animated.View
      testID="guided-tour-mascot"
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.mascot, style]}>
      {POSES.map(item => (
        <Image
          key={item.pose}
          source={item.source}
          contentFit="contain"
          style={[styles.pose, { opacity: item.pose === visiblePose ? 1 : 0 }]}
        />
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  mascot: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: WIDTH,
    height: MASCOT_MAX_HEIGHT,
    transformOrigin: 'bottom',
  },
  pose: StyleSheet.absoluteFill,
});
