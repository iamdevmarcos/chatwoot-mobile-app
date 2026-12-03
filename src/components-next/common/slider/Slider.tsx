import { useTailwind } from '@/theme/useTailwind';
import React, { useMemo } from 'react';
import { LayoutChangeEvent, StyleSheet } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  clamp,
  SharedValue,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  WithSpringConfig,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import {
  SLIDER_AXIS_SLOP,
  SLIDER_HIT_HEIGHT,
  SLIDER_KNOB_SIZE,
  SLIDER_TRACK_HEIGHT,
  sliderOffset,
  sliderOffsetFromTouch,
  sliderSeekPosition,
  sliderTravel,
} from './sliderSeek';

const IdleSpring: WithSpringConfig = {
  mass: 1,
  damping: 18,
  stiffness: 280,
};

const ProgressSpring: WithSpringConfig = {
  damping: 24,
  stiffness: 200,
};

const KNOB_BORDER_ACTIVE = 2;
const KNOB_BORDER_IDLE = 0;

type SliderProps = {
  currentPosition: SharedValue<number>;
  totalDuration: SharedValue<number>;
  manualSeekTo: (manualSeekPosition: number) => void;
  onScrubStart: () => void;
  onScrubCancel: () => void;
  trackColor: string;
  filledTrackColor: string;
  knobStyle: string;
  accessibilityLabel: string;
};

export const Slider = (props: SliderProps) => {
  const tailwind = useTailwind();
  const {
    currentPosition,
    totalDuration,
    manualSeekTo,
    onScrubStart,
    onScrubCancel,
    trackColor,
    filledTrackColor,
    knobStyle,
    accessibilityLabel,
  } = props;

  const sliderActive = useSharedValue(0);
  const isScrubbing = useSharedValue(false);
  const sliderMaxWidth = useSharedValue(0);
  const translationX = useSharedValue(0);

  useAnimatedReaction(
    () => currentPosition.value,
    next => {
      if (isScrubbing.value) return;
      translationX.value = withSpring(
        sliderOffset(next, sliderMaxWidth.value, totalDuration.value),
        ProgressSpring,
      );
    },
    [],
  );

  const didSeek = useSharedValue(false);

  const gesture = useMemo(
    () =>
      Gesture.Exclusive(
        Gesture.Pan()
          .maxPointers(1)
          .activeOffsetX([-SLIDER_AXIS_SLOP, SLIDER_AXIS_SLOP])
          .failOffsetY([-SLIDER_AXIS_SLOP, SLIDER_AXIS_SLOP])
          .onStart(() => {
            if (totalDuration.value <= 0) return;
            didSeek.value = false;
            isScrubbing.value = true;
            sliderActive.value = withSpring(1, IdleSpring);
            scheduleOnRN(onScrubStart);
          })
          .onUpdate(event => {
            if (totalDuration.value <= 0) return;
            translationX.value = clamp(
              sliderOffsetFromTouch(event.x, sliderMaxWidth.value),
              0,
              sliderTravel(sliderMaxWidth.value),
            );
          })
          .onEnd(event => {
            if (totalDuration.value <= 0) return;
            const offset = sliderOffsetFromTouch(event.x, sliderMaxWidth.value);
            translationX.value = offset;
            const seekToValue = sliderSeekPosition(
              offset,
              sliderMaxWidth.value,
              totalDuration.value,
            );
            currentPosition.value = seekToValue;
            didSeek.value = true;
            scheduleOnRN(manualSeekTo, seekToValue);
          })
          .onFinalize(() => {
            isScrubbing.value = false;
            sliderActive.value = withSpring(0, IdleSpring);
            if (!didSeek.value) scheduleOnRN(onScrubCancel);
            didSeek.value = false;
          }),
        Gesture.Tap().onEnd(event => {
          if (totalDuration.value <= 0) return;
          const offset = sliderOffsetFromTouch(event.x, sliderMaxWidth.value);
          translationX.value = offset;
          const seekToValue = sliderSeekPosition(offset, sliderMaxWidth.value, totalDuration.value);
          currentPosition.value = seekToValue;
          scheduleOnRN(manualSeekTo, seekToValue);
        }),
      ),
    [
      currentPosition,
      didSeek,
      isScrubbing,
      manualSeekTo,
      onScrubCancel,
      onScrubStart,
      sliderActive,
      sliderMaxWidth,
      totalDuration,
      translationX,
    ],
  );

  const handleLayout = (event: LayoutChangeEvent) => {
    sliderMaxWidth.value = event.nativeEvent.layout.width;
  };

  const animatedKnobStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translationX.value }],
    borderWidth: sliderActive.value ? withSpring(KNOB_BORDER_ACTIVE) : withSpring(KNOB_BORDER_IDLE),
  }));

  const animatedFilledTrack = useAnimatedStyle(() => ({
    width: translationX.value + SLIDER_KNOB_SIZE / 2,
  }));

  const trackStyle = {
    height: SLIDER_TRACK_HEIGHT,
    marginTop: -SLIDER_TRACK_HEIGHT / 2,
    top: '50%' as const,
  };

  return (
    <Animated.View style={tailwind.style('flex flex-row flex-1 mx-1.5')}>
      <GestureDetector gesture={gesture}>
        <Animated.View
          accessibilityLabel={accessibilityLabel}
          accessibilityRole="adjustable"
          onLayout={handleLayout}
          style={[
            tailwind.style('relative flex-1 justify-center'),
            { minHeight: SLIDER_HIT_HEIGHT },
          ]}>
          <Animated.View
            style={[tailwind.style('absolute left-0 right-0 rounded-full', trackColor), trackStyle]}
          />
          <Animated.View
            style={[
              tailwind.style('absolute left-0 rounded-full', filledTrackColor),
              trackStyle,
              animatedFilledTrack,
            ]}
          />
          <Animated.View
            style={[
              tailwind.style('absolute rounded-full', knobStyle),
              styles.knob,
              { backgroundColor: tailwind.color('text-white') },
              animatedKnobStyle,
            ]}
          />
        </Animated.View>
      </GestureDetector>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  knob: {
    width: SLIDER_KNOB_SIZE,
    height: SLIDER_KNOB_SIZE,
    top: '50%',
    marginTop: -SLIDER_KNOB_SIZE / 2,
    shadowColor: '#00000066',
    shadowOffset: { width: 0, height: 0.35 },
    shadowRadius: 4,
    shadowOpacity: 0.6,
    elevation: 2,
  },
});
