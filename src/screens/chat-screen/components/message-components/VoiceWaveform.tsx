import { useTailwind } from '@/theme/useTailwind';
import React, { useCallback, useMemo, useState } from 'react';
import { LayoutChangeEvent, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  clamp,
  SharedValue,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { SLIDER_AXIS_SLOP } from '@/components-next/common/slider/sliderSeek';

import {
  formatVoiceClock,
  waveformHeights,
  waveformRatio,
  waveformSeek,
} from './voiceWaveformModel';

const BAR_MAX_HEIGHT = 24;
const KNOB_SIZE = 8;
const PROGRESS_GLIDE_MS = 120;

type VoiceWaveformProps = {
  seed: string;
  currentPosition: SharedValue<number>;
  totalDuration: SharedValue<number>;
  manualSeekTo: (position: number) => void;
  onScrubStart: () => void;
  onScrubCancel: () => void;
  idleColor: string;
  playedColor: string;
  timeClass: string;
  accessibilityLabel: string;
};

function WaveBars({ heights, color, width }: { heights: number[]; color: string; width?: number }) {
  return (
    <View
      style={{
        height: BAR_MAX_HEIGHT,
        width,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 2,
      }}>
      {heights.map((height, index) => (
        <View
          key={index}
          style={{
            flex: 1,
            height: Math.max(3, height * BAR_MAX_HEIGHT),
            borderRadius: 99,
            backgroundColor: color,
          }}
        />
      ))}
    </View>
  );
}

export const VoiceWaveform = ({
  seed,
  currentPosition,
  totalDuration,
  manualSeekTo,
  onScrubStart,
  onScrubCancel,
  idleColor,
  playedColor,
  timeClass,
  accessibilityLabel,
}: VoiceWaveformProps) => {
  const tailwind = useTailwind();
  const heights = useMemo(() => waveformHeights(seed), [seed]);
  const [clock, setClock] = useState('0:00');
  const progress = useSharedValue(0);
  const trackWidth = useSharedValue(0);
  const isScrubbing = useSharedValue(false);
  const didSeek = useSharedValue(false);

  const publishClock = useCallback((milliseconds: number) => {
    const next = formatVoiceClock(milliseconds);
    setClock(current => (current === next ? current : next));
  }, []);

  useAnimatedReaction(
    () => {
      const position = currentPosition.value;
      const duration = totalDuration.value;
      const shown = position > 0 ? position : duration;
      return Math.floor((Number.isFinite(shown) ? shown : 0) / 1000);
    },
    (second, previous) => {
      if (second === previous) return;
      const position = currentPosition.value;
      const duration = totalDuration.value;
      const shown = position > 0 ? position : duration;
      scheduleOnRN(publishClock, shown);
    },
  );

  useAnimatedReaction(
    () => waveformRatio(currentPosition.value, totalDuration.value),
    ratio => {
      if (isScrubbing.value) return;
      progress.value = withTiming(ratio, { duration: PROGRESS_GLIDE_MS });
    },
  );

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
            scheduleOnRN(onScrubStart);
          })
          .onUpdate(event => {
            if (totalDuration.value <= 0 || trackWidth.value <= 0) return;
            const ratio = clamp(event.x / trackWidth.value, 0, 1);
            progress.value = ratio;
            currentPosition.value = ratio * totalDuration.value;
          })
          .onEnd(event => {
            if (totalDuration.value <= 0) return;
            const seekToValue = waveformSeek(event.x, trackWidth.value, totalDuration.value);
            progress.value = waveformRatio(seekToValue, totalDuration.value);
            currentPosition.value = seekToValue;
            didSeek.value = true;
            scheduleOnRN(manualSeekTo, seekToValue);
          })
          .onFinalize(() => {
            isScrubbing.value = false;
            if (!didSeek.value) scheduleOnRN(onScrubCancel);
            didSeek.value = false;
          }),
        Gesture.Tap().onEnd(event => {
          if (totalDuration.value <= 0) return;
          const seekToValue = waveformSeek(event.x, trackWidth.value, totalDuration.value);
          progress.value = waveformRatio(seekToValue, totalDuration.value);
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
      progress,
      totalDuration,
      trackWidth,
    ],
  );

  const handleLayout = (event: LayoutChangeEvent) => {
    trackWidth.value = event.nativeEvent.layout.width;
  };

  const playedClipStyle = useAnimatedStyle(() => ({
    width: progress.value * trackWidth.value,
  }));

  const playedRowStyle = useAnimatedStyle(() => ({
    width: trackWidth.value,
  }));

  const knobStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateX: clamp(
          progress.value * trackWidth.value - KNOB_SIZE / 2,
          0,
          Math.max(trackWidth.value - KNOB_SIZE, 0),
        ),
      },
    ],
  }));

  return (
    <View style={tailwind.style('flex-1 flex-row items-center')}>
      <GestureDetector gesture={gesture}>
        <View
          accessibilityLabel={accessibilityLabel}
          accessibilityRole="adjustable"
          onLayout={handleLayout}
          style={[tailwind.style('relative flex-1 justify-center mx-1.5'), { minHeight: 36 }]}>
          <WaveBars heights={heights} color={idleColor} />
          <Animated.View
            pointerEvents="none"
            style={[
              {
                position: 'absolute',
                left: 0,
                height: BAR_MAX_HEIGHT,
                top: '50%',
                marginTop: -BAR_MAX_HEIGHT / 2,
                overflow: 'hidden',
              },
              playedClipStyle,
            ]}>
            <Animated.View style={playedRowStyle}>
              <WaveBars heights={heights} color={playedColor} />
            </Animated.View>
          </Animated.View>
          <Animated.View
            pointerEvents="none"
            style={[
              {
                position: 'absolute',
                top: '50%',
                marginTop: -KNOB_SIZE / 2,
                width: KNOB_SIZE,
                height: KNOB_SIZE,
                borderRadius: KNOB_SIZE / 2,
                backgroundColor: playedColor,
              },
              knobStyle,
            ]}
          />
        </View>
      </GestureDetector>
      <Animated.Text
        style={[
          tailwind.style('min-w-[36px] text-right text-cxs font-inter-medium-24', timeClass),
          { fontVariant: ['tabular-nums'] },
        ]}>
        {clock}
      </Animated.Text>
    </View>
  );
};
