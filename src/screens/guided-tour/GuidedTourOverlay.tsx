import React, { useEffect, useMemo, useRef, useState } from 'react';
import { type LayoutChangeEvent, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { Button } from '@/components-next/button/Button';
import i18n from '@/i18n';
import { SCREEN_MARGIN } from '@/screens/settings/notification-tour/notificationTour';
import { useTailwind } from '@/theme/useTailwind';

import { GestureDemo } from './GestureDemo';
import {
  chapterProgress,
  guidedTourLayout,
  mascotPose,
  TAIL_HEIGHT,
  TOUR_MOVE_MS,
} from './guidedTour';
import type { GuidedTourInsets, GuidedTourStep } from './guidedTour';
import type { ShownStep } from './GuidedTourProvider';
import { SpotlightFrame } from './SpotlightFrame';
import { TourMascot } from './TourMascot';

const FADE_MS = 180;
const NO_SIZE = { width: 0, height: 0 };
const SLOW_STEP_MS = 600;
const TAIL_SIZE = TAIL_HEIGHT * Math.SQRT2;

type GuidedTourOverlayProps = {
  overlayRef: React.RefObject<View | null>;
  steps: GuidedTourStep[];
  shown: ShownStep | null;
  busy: boolean;
  changingChapter: boolean;
  insets: GuidedTourInsets;
  onResize: () => void;
  onNext: () => void;
  onBack: () => void;
  onSkip: () => void;
};

type TourCardProps = Pick<
  GuidedTourOverlayProps,
  'steps' | 'busy' | 'onNext' | 'onBack' | 'onSkip'
> & {
  shown: ShownStep;
};

function primaryLabel(index: number, count: number) {
  if (index === 0) return i18n.t('GUIDED_TOUR.START');
  if (index === count - 1) return i18n.t('GUIDED_TOUR.FINISH');
  return i18n.t('GUIDED_TOUR.NEXT');
}

function useSlowStep(busy: boolean) {
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    if (!busy) return undefined;
    const timer = setTimeout(() => setSlow(true), SLOW_STEP_MS);
    return () => {
      clearTimeout(timer);
      setSlow(false);
    };
  }, [busy]);

  return slow;
}

function CardHeader({ steps, shown, onSkip }: Pick<TourCardProps, 'steps' | 'shown' | 'onSkip'>) {
  const tailwind = useTailwind();
  const { step, index } = shown;
  const progress = chapterProgress(steps, index);

  return (
    <View style={tailwind.style('flex-row items-center justify-between min-h-[44px] -mt-2')}>
      <Text style={tailwind.style('shrink text-[13px] leading-[18px] text-gray-700')}>
        {i18n.t('GUIDED_TOUR.PROGRESS', {
          chapter: i18n.t(`GUIDED_TOUR.CHAPTER_${step.chapter.toUpperCase()}`),
          ...progress,
        })}
      </Text>
      {index < steps.length - 1 ? (
        <Pressable
          testID="guided-tour-skip"
          accessibilityRole="button"
          onPress={onSkip}
          style={tailwind.style('min-h-[44px] pl-4 justify-center')}>
          <Text style={tailwind.style('text-[15px] font-inter-medium-24 text-gray-950')}>
            {i18n.t('GUIDED_TOUR.SKIP')}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function TourCard({ steps, shown, busy, onNext, onBack, onSkip }: TourCardProps) {
  const tailwind = useTailwind();
  const { step, index } = shown;
  const isWelcome = index === 0;
  const slow = useSlowStep(busy);

  return (
    <View style={tailwind.style('rounded-[20px] bg-white p-5 gap-3 shrink')}>
      {isWelcome ? null : <CardHeader steps={steps} shown={shown} onSkip={onSkip} />}
      <Animated.ScrollView
        key={step.id}
        entering={FadeIn.duration(FADE_MS)}
        bounces={false}
        style={styles.copy}
        contentContainerStyle={tailwind.style('gap-3')}>
        <Text
          accessibilityRole="header"
          style={tailwind.style('text-[17px] leading-[22px] font-inter-medium-24 text-gray-950')}>
          {i18n.t(`GUIDED_TOUR.STEPS.${step.copy}.TITLE`)}
        </Text>
        <Text style={tailwind.style('text-[15px] leading-[22px] text-gray-900')}>
          {i18n.t(`GUIDED_TOUR.STEPS.${step.copy}.BODY`)}
        </Text>
        {step.demo ? <GestureDemo kind={step.demo} /> : null}
      </Animated.ScrollView>
      <View style={tailwind.style('flex-row gap-3 pt-1')}>
        <View style={tailwind.style('flex-1')}>
          <Button
            testID="guided-tour-back"
            variant="secondary"
            text={i18n.t(isWelcome ? 'GUIDED_TOUR.SKIP' : 'GUIDED_TOUR.BACK')}
            disabled={slow && !isWelcome}
            handlePress={isWelcome ? onSkip : onBack}
          />
        </View>
        <View style={tailwind.style('flex-1')}>
          <Button
            testID="guided-tour-next"
            text={primaryLabel(index, steps.length)}
            isLoading={slow}
            disabled={slow}
            handlePress={onNext}
          />
        </View>
      </View>
    </View>
  );
}

export function GuidedTourOverlay({
  overlayRef,
  shown,
  changingChapter,
  insets,
  onResize,
  ...card
}: GuidedTourOverlayProps) {
  const tailwind = useTailwind();
  const [cardHeight, setCardHeight] = useState(0);
  const width = useRef<number | null>(null);
  const placed = useRef(false);
  const cardY = useSharedValue(0);
  const cardOpacity = useSharedValue(0);
  const container = shown?.container ?? NO_SIZE;
  const { spotlight, cardTop, mascot, tail } = useMemo(
    () =>
      guidedTourLayout({
        target: shown?.rect ?? null,
        container,
        insets,
        cardHeight,
        index: shown?.index ?? 0,
      }),
    [cardHeight, container, insets, shown],
  );
  const measured = shown !== null && cardHeight > 0;

  useEffect(() => {
    if (!measured) return;
    cardY.value = placed.current
      ? withTiming(cardTop, { duration: TOUR_MOVE_MS, easing: Easing.inOut(Easing.cubic) })
      : cardTop;
    cardOpacity.value = withTiming(1, { duration: FADE_MS });
    placed.current = true;
  }, [cardOpacity, cardTop, cardY, measured]);

  const cardStyle = useAnimatedStyle(() => ({
    opacity: cardOpacity.value,
    transform: [{ translateY: cardY.value }],
  }));

  const onLayout = (event: LayoutChangeEvent) => {
    const next = event.nativeEvent.layout.width;
    if (width.current !== null && width.current !== next) onResize();
    width.current = next;
  };

  return (
    <View
      ref={overlayRef}
      testID="guided-tour"
      accessibilityViewIsModal
      collapsable={false}
      onLayout={onLayout}
      style={StyleSheet.absoluteFill}>
      {shown ? (
        <SpotlightFrame spotlight={changingChapter ? null : spotlight} container={container} />
      ) : null}
      <View style={StyleSheet.absoluteFill} onStartShouldSetResponder={() => true} />
      {shown ? (
        <Animated.View
          accessibilityLiveRegion="polite"
          pointerEvents="box-none"
          onLayout={event => setCardHeight(event.nativeEvent.layout.height)}
          style={[
            styles.card,
            { maxHeight: container.height - insets.top - insets.bottom - 2 * SCREEN_MARGIN },
            cardStyle,
          ]}>
          {tail && mascot ? (
            <View
              style={[
                tailwind.style('bg-white'),
                styles.tail,
                { left: mascot.centerX - SCREEN_MARGIN - TAIL_SIZE / 2 },
              ]}
            />
          ) : null}
          <TourCard shown={shown} {...card} />
        </Animated.View>
      ) : null}
      {shown ? (
        <TourMascot
          placement={measured ? mascot : null}
          pose={mascotPose(card.steps, shown.index)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { position: 'absolute', top: 0, left: SCREEN_MARGIN, right: SCREEN_MARGIN },
  tail: {
    position: 'absolute',
    bottom: -TAIL_SIZE / 2,
    width: TAIL_SIZE,
    height: TAIL_SIZE,
    borderRadius: 3,
    transform: [{ rotate: '45deg' }],
  },
  copy: { flexGrow: 0, flexShrink: 1 },
});
