import { useTailwind } from '@/theme/useTailwind';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import i18n from 'i18n';
import { Button } from '@/components-next/button/Button';

import { CARD_GAP, SCREEN_MARGIN, tooltipPlacement } from './notificationTour';
import type { useNotificationTour } from './useNotificationTour';

const SCRIM = 'rgba(12, 12, 12, 0.56)';
const NEON = '#70F250';
const HIGHLIGHT_RADIUS = 14;
const HIGHLIGHT_BORDER = 2;
const FADE_MS = 180;

type Tour = ReturnType<typeof useNotificationTour>;

const STEP_KEYS = {
  welcome: 'WELCOME',
  account: 'ACCOUNT',
  events: 'EVENTS',
  inboxes: 'INBOXES',
  unowned: 'UNOWNED',
  done: 'DONE',
} as const;

function Scrim({ style }: { style: object }) {
  return <View style={[styles.scrim, style]} />;
}

function SpotlightMask({ tour }: { tour: Tour }) {
  const { spotlight, container } = tour;
  if (!spotlight) {
    return <Scrim style={StyleSheet.absoluteFill} />;
  }
  const right = spotlight.x + spotlight.width;
  const bottom = spotlight.y + spotlight.height;
  return (
    <>
      <Scrim style={{ top: 0, left: 0, right: 0, height: spotlight.y }} />
      <Scrim style={{ top: bottom, left: 0, right: 0, bottom: 0 }} />
      <Scrim style={{ top: spotlight.y, left: 0, width: spotlight.x, height: spotlight.height }} />
      <Scrim
        style={{
          top: spotlight.y,
          left: right,
          width: Math.max(0, container.width - right),
          height: spotlight.height,
        }}
      />
      <View
        pointerEvents="none"
        style={[
          styles.highlight,
          {
            top: spotlight.y,
            left: spotlight.x,
            width: spotlight.width,
            height: spotlight.height,
          },
        ]}
      />
    </>
  );
}

function tooltipPosition(tour: Tour) {
  const placement = tooltipPlacement(tour.spotlight, tour.container);
  if (placement === 'center') {
    return { top: 0, bottom: 0, justifyContent: 'center' as const };
  }
  if (!tour.spotlight) {
    return {};
  }
  if (placement === 'below') {
    return { top: tour.spotlight.y + tour.spotlight.height + CARD_GAP };
  }
  return { bottom: tour.container.height - tour.spotlight.y + CARD_GAP };
}

function TourCard({ tour }: { tour: Tour }) {
  const tailwind = useTailwind();
  const { step, index, count } = tour;
  const key = STEP_KEYS[step.id];
  const isFirst = step.id === 'welcome';
  const isLast = index === count - 1;
  const primaryLabel = isFirst
    ? i18n.t('SETTINGS.NOTIFICATION_TOUR.START')
    : isLast
      ? i18n.t('SETTINGS.NOTIFICATION_TOUR.FINISH')
      : i18n.t('SETTINGS.NOTIFICATION_TOUR.NEXT');

  return (
    <Animated.View
      key={step.id}
      entering={FadeIn.duration(FADE_MS)}
      accessibilityLiveRegion="polite"
      style={[styles.cardWrapper, tooltipPosition(tour)]}
      pointerEvents="box-none">
      <Animated.View
        onLayout={tour.onCardLayout}
        style={tailwind.style('rounded-[20px] bg-white p-5 gap-3')}>
        {!isFirst && !isLast ? (
          <Animated.Text style={tailwind.style('text-[13px] leading-[18px] text-gray-700')}>
            {i18n.t('SETTINGS.NOTIFICATION_TOUR.PROGRESS', { current: index, total: count - 2 })}
          </Animated.Text>
        ) : null}
        <Animated.Text
          style={tailwind.style('text-[17px] leading-[22px] font-inter-medium-24 text-gray-950')}>
          {i18n.t(`SETTINGS.NOTIFICATION_TOUR.${key}_TITLE`)}
        </Animated.Text>
        <Animated.Text style={tailwind.style('text-[15px] leading-[22px] text-gray-900')}>
          {i18n.t(`SETTINGS.NOTIFICATION_TOUR.${key}_BODY`)}
        </Animated.Text>
        {step.target ? (
          <Animated.Text style={tailwind.style('text-[13px] leading-[18px] text-gray-700')}>
            {i18n.t('SETTINGS.NOTIFICATION_TOUR.TRY_HINT')}
          </Animated.Text>
        ) : null}
        <Animated.View style={tailwind.style('flex-row gap-3 pt-1')}>
          {!isLast ? (
            <Animated.View style={tailwind.style('flex-1')}>
              <Button
                variant="secondary"
                text={
                  isFirst
                    ? i18n.t('SETTINGS.NOTIFICATION_TOUR.NOT_NOW')
                    : i18n.t('SETTINGS.NOTIFICATION_TOUR.SKIP')
                }
                handlePress={tour.skip}
              />
            </Animated.View>
          ) : null}
          <Animated.View style={tailwind.style('flex-1')}>
            <Button text={primaryLabel} handlePress={tour.next} />
          </Animated.View>
        </Animated.View>
      </Animated.View>
    </Animated.View>
  );
}

export function NotificationTourOverlay({ tour }: { tour: Tour }) {
  if (!tour.active) {
    return null;
  }
  return (
    <View
      ref={tour.overlayRef}
      onLayout={tour.onOverlayLayout}
      pointerEvents="box-none"
      collapsable={false}
      style={StyleSheet.absoluteFill}>
      <SpotlightMask tour={tour} />
      <TourCard tour={tour} />
    </View>
  );
}

const styles = StyleSheet.create({
  scrim: {
    position: 'absolute',
    backgroundColor: SCRIM,
  },
  highlight: {
    position: 'absolute',
    borderRadius: HIGHLIGHT_RADIUS,
    borderWidth: HIGHLIGHT_BORDER,
    borderColor: NEON,
  },
  cardWrapper: {
    position: 'absolute',
    left: SCREEN_MARGIN,
    right: SCREEN_MARGIN,
  },
});
