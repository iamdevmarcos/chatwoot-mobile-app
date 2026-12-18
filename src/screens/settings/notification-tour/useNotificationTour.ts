import { useCallback, useEffect, useRef, useState } from 'react';
import type { LayoutChangeEvent, ScrollView, View } from 'react-native';
import { BackHandler } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  SECTION_TOP_INSET,
  SPOTLIGHT_PADDING,
  nextStepIndex,
  relativeToContainer,
  scrollGapForCard,
  scrollOffsetForTarget,
  spotlightRect,
  trimTopInset,
} from './notificationTour';
import type { TourRect, TourSize, TourStep, TourTarget } from './notificationTour';
import { hasSeenNotificationTour, markNotificationTourSeen } from './notificationTourStorage';

const MEASURE_DELAY_MS = 80;
const AUTO_START_DELAY_MS = 400;

type UseNotificationTourOptions = {
  steps: TourStep[];
  ready: boolean;
  scrollRef: React.RefObject<ScrollView | null>;
};

function measureInWindow(view: View | null | undefined): Promise<TourRect | null> {
  return new Promise(resolve => {
    if (!view) {
      resolve(null);
      return;
    }
    view.measureInWindow((x, y, width, height) => resolve({ x, y, width, height }));
  });
}

export function useNotificationTour({ steps, ready, scrollRef }: UseNotificationTourOptions) {
  const [active, setActive] = useState(false);
  const [index, setIndex] = useState(0);
  const [spotlight, setSpotlight] = useState<TourRect | null>(null);
  const [container, setContainer] = useState<TourSize>({ width: 0, height: 0 });
  const [cardHeight, setCardHeight] = useState(0);
  const { top: topInset } = useSafeAreaInsets();
  const overlayRef = useRef<View>(null);
  const targetViews = useRef<Partial<Record<TourTarget, View | null>>>({});
  const targetOffsets = useRef<Partial<Record<TourTarget, number>>>({});
  const step = steps[index];

  const start = useCallback(() => {
    setIndex(0);
    setSpotlight(null);
    setActive(true);
  }, []);

  const finish = useCallback(() => {
    setActive(false);
    setSpotlight(null);
    scrollRef.current?.scrollTo({ y: 0, animated: true });
    void markNotificationTourSeen();
  }, [scrollRef]);

  const next = useCallback(() => {
    const nextIndex = nextStepIndex(index, steps.length);
    if (nextIndex === null) {
      finish();
      return;
    }
    setIndex(nextIndex);
  }, [finish, index, steps.length]);

  useEffect(() => {
    if (!ready) {
      return undefined;
    }
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    hasSeenNotificationTour().then(seen => {
      if (!seen && !cancelled) {
        timer = setTimeout(start, AUTO_START_DELAY_MS);
      }
    });
    return () => {
      cancelled = true;
      if (timer) {
        clearTimeout(timer);
      }
    };
  }, [ready, start]);

  useEffect(() => {
    if (!active || !step) {
      return undefined;
    }
    const target = step.target;
    if (!target) {
      setSpotlight(null);
      scrollRef.current?.scrollTo({ y: 0, animated: false });
      return undefined;
    }
    const offset = targetOffsets.current[target] ?? 0;
    scrollRef.current?.scrollTo({
      y: scrollOffsetForTarget(offset, scrollGapForCard(cardHeight, topInset)),
      animated: false,
    });
    let cancelled = false;
    const timer = setTimeout(() => {
      Promise.all([
        measureInWindow(targetViews.current[target]),
        measureInWindow(overlayRef.current),
      ]).then(([targetRect, containerRect]) => {
        if (cancelled || !targetRect || !containerRect) {
          return;
        }
        setSpotlight(
          spotlightRect(
            trimTopInset(relativeToContainer(targetRect, containerRect), SECTION_TOP_INSET),
            { width: containerRect.width, height: containerRect.height },
            SPOTLIGHT_PADDING,
          ),
        );
      });
    }, MEASURE_DELAY_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [active, cardHeight, scrollRef, step, topInset]);

  useEffect(() => {
    if (!active) {
      return undefined;
    }
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      finish();
      return true;
    });
    return () => subscription.remove();
  }, [active, finish]);

  const targetProps = useCallback(
    (target: TourTarget) => ({
      ref: (node: View | null) => {
        targetViews.current[target] = node;
      },
      onLayout: (event: LayoutChangeEvent) => {
        targetOffsets.current[target] = event.nativeEvent.layout.y;
      },
      collapsable: false,
    }),
    [],
  );

  const onOverlayLayout = useCallback((event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setContainer({ width, height });
  }, []);

  const onCardLayout = useCallback((event: LayoutChangeEvent) => {
    setCardHeight(event.nativeEvent.layout.height);
  }, []);

  return {
    active,
    step,
    index,
    count: steps.length,
    spotlight,
    container,
    overlayRef,
    onOverlayLayout,
    onCardLayout,
    targetProps,
    start,
    next,
    skip: finish,
  };
}
