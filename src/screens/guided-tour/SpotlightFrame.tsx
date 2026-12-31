import React, { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import type { TourRect, TourSize } from '@/screens/settings/notification-tour/notificationTour';

import { TOUR_MOVE_MS } from './guidedTour';

const SCRIM = 'rgba(12, 12, 12, 0.56)';
const NEON = '#70F250';
const RADIUS = 14;
const RING = 2;

const timing = { duration: TOUR_MOVE_MS, easing: Easing.inOut(Easing.cubic) };

const centerOf = ({ x, y, width, height }: TourRect): TourRect => ({
  x: x + width / 2,
  y: y + height / 2,
  width: 0,
  height: 0,
});

export function SpotlightFrame({
  spotlight,
  container,
}: {
  spotlight: TourRect | null;
  container: TourSize;
}) {
  const reach = Math.max(container.width, container.height);
  const x = useSharedValue(container.width / 2);
  const y = useSharedValue(container.height / 2);
  const width = useSharedValue(0);
  const height = useSharedValue(0);
  const ring = useSharedValue(0);
  const last = useRef<TourRect | null>(null);

  useEffect(() => {
    const jump = (rect: TourRect) => {
      x.value = rect.x;
      y.value = rect.y;
      width.value = rect.width;
      height.value = rect.height;
    };
    const glide = (rect: TourRect) => {
      x.value = withTiming(rect.x, timing);
      y.value = withTiming(rect.y, timing);
      width.value = withTiming(rect.width, timing);
      height.value = withTiming(rect.height, timing);
    };

    if (spotlight) {
      if (!last.current) jump(centerOf(spotlight));
      glide(spotlight);
    } else if (last.current) {
      glide(centerOf(last.current));
    }
    ring.value = withTiming(spotlight ? 1 : 0, timing);
    last.current = spotlight;
  }, [height, ring, spotlight, width, x, y]);

  const frameStyle = useAnimatedStyle(() => ({
    left: x.value - reach,
    top: y.value - reach,
    width: width.value + 2 * reach,
    height: height.value + 2 * reach,
  }));
  const ringStyle = useAnimatedStyle(() => ({ opacity: ring.value }));

  return (
    <View pointerEvents="none" style={styles.clip}>
      <Animated.View
        style={[styles.frame, { borderWidth: reach, borderRadius: reach + RADIUS }, frameStyle]}>
        <Animated.View style={[styles.ring, ringStyle]} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  clip: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  frame: { position: 'absolute', borderColor: SCRIM },
  ring: {
    ...StyleSheet.absoluteFill,
    borderWidth: RING,
    borderColor: NEON,
    borderRadius: RADIUS,
  },
});
