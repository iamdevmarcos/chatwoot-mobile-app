import React, { createContext, useContext, useEffect, type ReactNode } from 'react';
import { View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { useTailwind } from '@/theme/useTailwind';

import {
  SKELETON_BAND_RATIO,
  SKELETON_RADIUS,
  SKELETON_SHIMMER_MS,
  skeletonBandOffset,
} from './skeletonLayout';
import { skeletonTone, type SkeletonSurface } from './skeletonTone';
import { useReduceMotion } from './useReduceMotion';

const SkeletonProgressContext = createContext<SharedValue<number> | null>(null);
const SkeletonSurfaceContext = createContext<SkeletonSurface>('canvas');

const useSkeletonProgress = () => {
  const parent = useContext(SkeletonProgressContext);
  const local = useSharedValue(0);
  const reduceMotion = useReduceMotion();

  useEffect(() => {
    if (parent || reduceMotion !== false) {
      local.value = 0;
      return;
    }
    local.value = withRepeat(
      withTiming(1, { duration: SKELETON_SHIMMER_MS, easing: Easing.inOut(Easing.quad) }),
      -1,
      false,
    );
    return () => {
      cancelAnimation(local);
    };
  }, [local, parent, reduceMotion]);

  return parent ?? local;
};

type SkeletonGroupProps = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  surface?: SkeletonSurface;
};

export const SkeletonGroup = ({ children, style, surface = 'canvas' }: SkeletonGroupProps) => {
  const reduceMotion = useReduceMotion();
  const progress = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion !== false) {
      progress.value = 0;
      return;
    }
    progress.value = withRepeat(
      withTiming(1, { duration: SKELETON_SHIMMER_MS, easing: Easing.inOut(Easing.quad) }),
      -1,
      false,
    );
    return () => {
      cancelAnimation(progress);
    };
  }, [progress, reduceMotion]);

  return (
    <SkeletonProgressContext.Provider value={progress}>
      <SkeletonSurfaceContext.Provider value={surface}>
        <View
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel="Carregando"
          style={style}>
          {children}
        </View>
      </SkeletonSurfaceContext.Provider>
    </SkeletonProgressContext.Provider>
  );
};

type SkeletonProps = {
  width: DimensionValue;
  height: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
};

export const Skeleton = ({ width, height, radius = SKELETON_RADIUS, style }: SkeletonProps) => {
  const tone = skeletonTone(useTailwind().isDark, useContext(SkeletonSurfaceContext));
  const reduceMotion = useReduceMotion();
  const progress = useSkeletonProgress();
  const measured = useSharedValue(0);
  const holdStill = useSharedValue(true);

  useEffect(() => {
    holdStill.value = reduceMotion !== false;
  }, [holdStill, reduceMotion]);

  const bandStyle = useAnimatedStyle(() => {
    const still = holdStill.value;
    const bandWidth = Math.max(measured.value * SKELETON_BAND_RATIO, 1);
    return {
      width: bandWidth,
      opacity: still ? 0 : 1,
      transform: [{ translateX: skeletonBandOffset(progress.value, measured.value, still) }],
    };
  });

  return (
    <View
      accessible={false}
      onLayout={event => {
        measured.value = event.nativeEvent.layout.width;
      }}
      style={[
        {
          width,
          height,
          borderRadius: radius,
          backgroundColor: tone.base,
          overflow: 'hidden',
        },
        style,
      ]}>
      <Animated.View
        pointerEvents="none"
        style={[
          { position: 'absolute', top: 0, bottom: 0, backgroundColor: tone.highlight },
          bandStyle,
        ]}
      />
    </View>
  );
};
