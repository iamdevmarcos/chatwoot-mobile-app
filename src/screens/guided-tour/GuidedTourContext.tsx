import React, {
  createContext,
  type PropsWithChildren,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
} from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';

import type { GuidedTourChapter, GuidedTourTarget } from './guidedTour';

export type GuidedTourBoard = { open: () => void; close: () => void };

export type GuidedTourScroller = {
  scrollTo: (offset: number) => void;
  anchor: React.RefObject<View | null> | null;
};

export type GuidedTourRegistry = {
  start: () => void;
  registerTarget: (target: GuidedTourTarget, view: View) => () => void;
  registerScroller: (chapter: GuidedTourChapter, scroller: GuidedTourScroller) => () => void;
  setReady: (chapter: GuidedTourChapter, ready: boolean) => void;
  setBoard: (board: GuidedTourBoard | null) => void;
};

const noop = () => undefined;

const GuidedTourContext = createContext<GuidedTourRegistry>({
  start: noop,
  registerTarget: () => noop,
  registerScroller: () => noop,
  setReady: noop,
  setBoard: noop,
});

export const GuidedTourRegistryProvider = GuidedTourContext.Provider;

const TourSampleContext = createContext(false);

export const TourSampleProvider = TourSampleContext.Provider;

export function useTourSample() {
  return useContext(TourSampleContext);
}

export function useGuidedTour() {
  return useContext(GuidedTourContext);
}

export function useTourTarget(target: GuidedTourTarget | null) {
  const { registerTarget } = useGuidedTour();
  const ref = useCallback(
    (view: View | null) => (target && view ? registerTarget(target, view) : undefined),
    [registerTarget, target],
  );
  return useMemo(() => ({ ref, collapsable: false }), [ref]);
}

export function TourTarget({
  id,
  style,
  children,
}: PropsWithChildren<{ id: GuidedTourTarget | null; style?: StyleProp<ViewStyle> }>) {
  const target = useTourTarget(id);
  return (
    <View {...target} style={style}>
      {children}
    </View>
  );
}

export function useTourChapter(
  chapter: GuidedTourChapter,
  {
    ready,
    anchored = false,
    scrollTo,
  }: { ready: boolean; anchored?: boolean; scrollTo: (offset: number) => void },
) {
  const { registerScroller, setReady } = useGuidedTour();
  const anchor = useRef<View>(null);
  const latestScroll = useRef(scrollTo);

  useEffect(() => {
    latestScroll.current = scrollTo;
  }, [scrollTo]);

  useEffect(
    () =>
      registerScroller(chapter, {
        scrollTo: offset => latestScroll.current(offset),
        anchor: anchored ? anchor : null,
      }),
    [anchored, chapter, registerScroller],
  );

  useEffect(() => {
    setReady(chapter, ready);
    return () => setReady(chapter, false);
  }, [chapter, ready, setReady]);

  return anchor;
}
