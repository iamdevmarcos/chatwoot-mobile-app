import React, {
  type PropsWithChildren,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { BackHandler, Keyboard, StyleSheet, View } from 'react-native';
import {
  type NavigationProp,
  type ParamListBase,
  useIsFocused,
  useNavigation,
} from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  relativeToContainer,
  trimTopInset,
} from '@/screens/settings/notification-tour/notificationTour';
import type { TourRect, TourSize } from '@/screens/settings/notification-tour/notificationTour';

import { sameRect } from './guidedTour';
import type { GuidedTourChapter, GuidedTourStep, GuidedTourTarget } from './guidedTour';
import { GuidedTourRegistryProvider, TourSampleProvider } from './GuidedTourContext';
import type { GuidedTourBoard, GuidedTourRegistry, GuidedTourScroller } from './GuidedTourContext';
import { GuidedTourOverlay } from './GuidedTourOverlay';
import { hasSeenGuidedTour, markGuidedTourSeen } from './guidedTourStorage';
import { useGuidedTourSteps } from './useGuidedTourSteps';

const AUTO_START_DELAY_MS = 800;
const POLL_MS = 80;
const READY_TIMEOUT_MS = 8000;
const TARGET_TIMEOUT_MS = 800;
const SETTLE_TIMEOUT_MS = 1500;
const SCROLL_TOP_GAP = 24;

export type ShownStep = {
  step: GuidedTourStep;
  index: number;
  rect: TourRect | null;
  container: TourSize;
};

type Run = { steps: GuidedTourStep[]; index: number; direction: 1 | -1 };

function pause(duration: number) {
  return new Promise<void>(resolve => {
    setTimeout(resolve, duration);
  });
}

async function waitUntil(condition: () => boolean, timeout: number): Promise<boolean> {
  const deadline = Date.now() + timeout;
  while (!condition()) {
    if (Date.now() >= deadline) return false;
    await pause(POLL_MS);
  }
  return true;
}

function measure(view: View): Promise<TourRect> {
  return new Promise(resolve => {
    view.measureInWindow((x, y, width, height) => resolve({ x, y, width, height }));
  });
}

async function measureSettled(view: View): Promise<TourRect> {
  const deadline = Date.now() + SETTLE_TIMEOUT_MS;
  let previous = await measure(view);
  while (Date.now() < deadline) {
    await pause(POLL_MS);
    const current = await measure(view);
    if (sameRect(previous, current)) return current;
    previous = current;
  }
  return previous;
}

export function GuidedTourProvider({ children }: PropsWithChildren) {
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const focused = useIsFocused();
  const insets = useSafeAreaInsets();
  const availableSteps = useGuidedTourSteps();
  const latestSteps = useRef(availableSteps);
  const views = useRef<Partial<Record<GuidedTourTarget, View>>>({});
  const scrollers = useRef<Partial<Record<GuidedTourChapter, GuidedTourScroller>>>({});
  const ready = useRef<Partial<Record<GuidedTourChapter, boolean>>>({});
  const board = useRef<GuidedTourBoard | null>(null);
  const chapter = useRef<GuidedTourChapter | null>(null);
  const overlayRef = useRef<View>(null);
  const [run, setRun] = useState<Run | null>(null);
  const [shown, setShown] = useState<ShownStep | null>(null);
  const [firstAccess, setFirstAccess] = useState(false);
  const active = run !== null;

  useEffect(() => {
    latestSteps.current = availableSteps;
  }, [availableSteps]);

  const start = useCallback(() => {
    Keyboard.dismiss();
    chapter.current = null;
    setShown(null);
    setRun({ steps: latestSteps.current, index: 0, direction: 1 });
  }, []);

  const stop = useCallback(() => {
    if (chapter.current === 'kanban') board.current?.close();
    chapter.current = null;
    setFirstAccess(false);
    setRun(null);
    setShown(null);
    void markGuidedTourSeen();
  }, []);

  const openChapter = useCallback(
    (next: GuidedTourChapter) => {
      if (chapter.current === next) return;
      const openTab = (screen: string, params?: object) =>
        navigation.navigate('Tab', { screen, params });

      if (chapter.current === 'kanban') board.current?.close();
      if (next === 'conversations') openTab('Conversations');
      if (next === 'crm') openTab('Crm', { screen: 'CrmHome' });
      if (next === 'settings') openTab('Settings', { screen: 'SettingsScreen' });
      if (next === 'kanban') {
        openTab('Crm');
        board.current?.open();
      }
      chapter.current = next;
    },
    [navigation],
  );

  const finish = useCallback(() => {
    if (run) openChapter(run.steps[0].chapter);
    stop();
  }, [openChapter, run, stop]);

  const move = useCallback(
    (direction: 1 | -1) => {
      if (!run || shown?.index !== run.index) return;
      const index = run.index + direction;
      if (index < 0) {
        stop();
        return;
      }
      if (index >= run.steps.length) {
        finish();
        return;
      }
      setRun({ ...run, index, direction });
    },
    [finish, run, shown, stop],
  );

  useEffect(() => {
    if (!run) return undefined;
    const step = run.steps[run.index];
    let cancelled = false;

    const skipStep = () => setRun({ ...run, index: run.index + run.direction });

    const revealTarget = async (view: View) => {
      const scroller = scrollers.current[step.chapter];
      if (!scroller) return;
      const anchor = scroller.anchor?.current;
      if (!anchor) {
        scroller.scrollTo(0);
        return;
      }
      const [targetRect, anchorRect] = await Promise.all([measure(view), measure(anchor)]);
      const offset = targetRect.y + (step.topInset ?? 0) - anchorRect.y;
      if (!cancelled) scroller.scrollTo(Math.max(0, offset - insets.top - SCROLL_TOP_GAP));
    };

    const locate = async () => {
      if (step.chapter === 'kanban' && !board.current) {
        skipStep();
        return;
      }
      openChapter(step.chapter);
      const { target } = step;
      if (target) {
        await waitUntil(() => cancelled || ready.current[step.chapter] === true, READY_TIMEOUT_MS);
        await waitUntil(() => cancelled || Boolean(views.current[target]), TARGET_TIMEOUT_MS);
      }
      await waitUntil(() => cancelled || Boolean(overlayRef.current), TARGET_TIMEOUT_MS);
      if (cancelled || !overlayRef.current) return;

      const container = await measure(overlayRef.current);
      const view = target ? views.current[target] : undefined;
      if (cancelled) return;
      if (!view) {
        if (step.optional) skipStep();
        else setShown({ step, index: run.index, rect: null, container });
        return;
      }

      if (target !== 'tab-bar') await revealTarget(view);
      const rect = trimTopInset(
        relativeToContainer(await measureSettled(view), container),
        step.topInset ?? 0,
      );
      if (!cancelled) setShown({ step, index: run.index, rect, container });
    };

    void locate();
    return () => {
      cancelled = true;
    };
  }, [insets.top, openChapter, run]);

  useEffect(() => {
    if (!focused || active) return undefined;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    void hasSeenGuidedTour().then(seen => {
      if (seen || cancelled) return;
      setFirstAccess(true);
      timer = setTimeout(start, AUTO_START_DELAY_MS);
    });
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [active, focused, start]);

  useEffect(() => {
    if (!active || !focused) return undefined;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      move(-1);
      return true;
    });
    return () => subscription.remove();
  }, [active, focused, move]);

  const relocate = useCallback(() => setRun(current => current && { ...current }), []);

  const registry = useMemo<GuidedTourRegistry>(
    () => ({
      start,
      registerTarget: (target, view) => {
        views.current[target] = view;
        return () => {
          if (views.current[target] === view) delete views.current[target];
        };
      },
      registerScroller: (owner, scroller) => {
        scrollers.current[owner] = scroller;
        return () => {
          if (scrollers.current[owner] === scroller) delete scrollers.current[owner];
        };
      },
      setReady: (owner, value) => {
        ready.current[owner] = value;
      },
      setBoard: value => {
        board.current = value;
      },
    }),
    [start],
  );

  return (
    <GuidedTourRegistryProvider value={registry}>
      <View
        style={styles.content}
        importantForAccessibility={active ? 'no-hide-descendants' : 'auto'}>
        <TourSampleProvider value={active || firstAccess}>{children}</TourSampleProvider>
      </View>
      {run ? (
        <GuidedTourOverlay
          overlayRef={overlayRef}
          steps={run.steps}
          shown={shown}
          busy={shown?.index !== run.index}
          changingChapter={shown?.step.chapter !== run.steps[run.index].chapter}
          insets={insets}
          onResize={relocate}
          onNext={() => move(1)}
          onBack={() => move(-1)}
          onSkip={stop}
        />
      ) : null}
    </GuidedTourRegistryProvider>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1 },
});
