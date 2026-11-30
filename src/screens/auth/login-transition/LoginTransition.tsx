import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AccessibilityInfo,
  Platform,
  StyleSheet,
  useWindowDimensions,
  View,
  type ViewStyle,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
  type AnimatedStyle,
} from 'react-native-reanimated';

import i18n from '@/i18n';

import { playLoginChime } from './loginChime';
import { LoginMark } from './LoginMark';
import {
  AFTER_CLOSE_MS,
  BEFORE_WIPE_MS,
  BUTTON_FADE_MS,
  CLOSE_MS,
  COLLAPSE_HOLD_MS,
  COLLAPSE_MS,
  closeRingFrame,
  FORM_FADE_MS,
  FORM_SHIFT,
  initialArcRotation,
  LABEL_FADE_MS,
  LOGIN_GREEN,
  MARK_FROM_SCALE,
  MARK_IN_MS,
  MARK_SIZE,
  MIN_SPIN_MS,
  PRESS_DELAY_MS,
  PULSE_MS,
  PULSE_SCALE,
  RING_DASH_START,
  spinAngle,
  TRAVEL_MS,
  travelToCenter,
  waitRemaining,
  WIPE_DIAMETER,
  WIPE_FADE_MS,
  WIPE_MS,
  wipeScaleForScreen,
  type ButtonOrigin,
} from './loginMotion';

export type LoginTaskResult = 'success' | 'mfa' | 'setup' | 'error' | 'busy';
export type EntranceResult = 'success' | 'setup' | 'busy';
type Phase = 'idle' | 'playing';

interface RunFromButtonArgs {
  origin: ButtonOrigin | null;
  label: string;
  reduceMotion: boolean;
  task: () => Promise<LoginTaskResult>;
}

interface LoginTransitionValue {
  phase: Phase;
  sessionHeld: boolean;
  buttonHidden: boolean;
  formStyle: AnimatedStyle<ViewStyle>;
  runFromButton: (args: RunFromButtonArgs) => Promise<LoginTaskResult>;
  playEntrance: (task: () => Promise<'success' | 'setup'>) => Promise<EntranceResult>;
}

const collapseEase = Easing.bezier(0.6, 0, 0.3, 1);
const travelEase = Easing.bezier(0.5, 0, 0.2, 1);
const popEase = Easing.bezier(0.2, 0.8, 0.2, 1);
const wipeEase = Easing.bezier(0.65, 0, 0.3, 1);

const LoginTransitionContext = createContext<LoginTransitionValue>({
  phase: 'idle',
  sessionHeld: false,
  buttonHidden: false,
  formStyle: {} as AnimatedStyle<ViewStyle>,
  runFromButton: ({ task }) => task(),
  playEntrance: task => task(),
});

function sleep(ms: number) {
  return new Promise<void>(resolve => {
    setTimeout(resolve, ms);
  });
}

function nextFrame() {
  return new Promise<void>(resolve => {
    requestAnimationFrame(() => resolve());
  });
}

function tap(kind: 'light' | 'error') {
  if (Platform.OS === 'web') {
    return;
  }
  if (kind === 'error') {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    return;
  }
  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
}

export function useLoginTransition() {
  return useContext(LoginTransitionContext);
}

export function LoginTransitionProvider({ children }: { children: React.ReactNode }) {
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const [phase, setPhase] = useState<Phase>('idle');
  const [sessionHeld, setSessionHeld] = useState(false);
  const [ghostLabel, setGhostLabel] = useState('');
  const [reduceMotion, setReduceMotion] = useState(false);

  const lock = useRef(false);
  const runId = useRef(0);
  const spinning = useRef(false);
  const rafId = useRef(0);
  const overlayRef = useRef<View>(null);
  const overlayBox = useRef({ x: 0, y: 0, width: 0, height: 0 });
  const reduceMotionRef = useRef(reduceMotion);
  reduceMotionRef.current = reduceMotion;

  const screenW = useSharedValue(windowWidth);
  const screenH = useSharedValue(windowHeight);
  const originX = useSharedValue(0);
  const originY = useSharedValue(0);
  const originW = useSharedValue(0);
  const originH = useSharedValue(0);
  const width = useSharedValue(0);
  const travelX = useSharedValue(0);
  const travelY = useSharedValue(0);
  const buttonOpacity = useSharedValue(1);
  const labelOpacity = useSharedValue(1);
  const formOpacity = useSharedValue(1);
  const formShift = useSharedValue(0);
  const rotation = useSharedValue(0);
  const dash = useSharedValue(RING_DASH_START);
  const arcRotation = useSharedValue(initialArcRotation());
  const dotsOpacity = useSharedValue(1);
  const markOpacity = useSharedValue(0);
  const markScale = useSharedValue(MARK_FROM_SCALE);
  const wipeScale = useSharedValue(0);
  const wipeOpacity = useSharedValue(0);
  const wipeCover = useSharedValue(WIPE_DIAMETER);

  const readOverlay = useCallback(() => {
    return new Promise<void>(resolve => {
      const node = overlayRef.current;
      if (!node) {
        screenW.value = windowWidth;
        screenH.value = windowHeight;
        resolve();
        return;
      }
      node.measureInWindow((x, y, width, height) => {
        if (width > 0 && height > 0) {
          overlayBox.current = { x, y, width, height };
          screenW.value = width;
          screenH.value = height;
        } else {
          screenW.value = windowWidth;
          screenH.value = windowHeight;
        }
        resolve();
      });
    });
  }, [screenH, screenW, windowHeight, windowWidth]);

  useEffect(() => {
    void readOverlay();
  }, [readOverlay]);

  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => {
      subscription.remove();
      cancelAnimationFrame(rafId.current);
    };
  }, []);

  const syncScreen = useCallback(() => {
    const box = overlayBox.current;
    if (box.width > 0 && box.height > 0) {
      screenW.value = box.width;
      screenH.value = box.height;
      return;
    }
    screenW.value = windowWidth;
    screenH.value = windowHeight;
  }, [screenH, screenW, windowHeight, windowWidth]);

  const stopSpin = useCallback(() => {
    spinning.current = false;
    cancelAnimationFrame(rafId.current);
  }, []);

  const startSpin = useCallback(() => {
    stopSpin();
    spinning.current = true;
    let last = performance.now();
    const step = (now: number) => {
      if (!spinning.current) {
        return;
      }
      rotation.value = spinAngle(rotation.value, now - last);
      last = now;
      rafId.current = requestAnimationFrame(step);
    };
    rafId.current = requestAnimationFrame(step);
  }, [rotation, stopSpin]);

  const resetHidden = useCallback(() => {
    stopSpin();
    cancelAnimation(width);
    cancelAnimation(travelX);
    cancelAnimation(travelY);
    cancelAnimation(buttonOpacity);
    cancelAnimation(labelOpacity);
    cancelAnimation(formOpacity);
    cancelAnimation(formShift);
    cancelAnimation(markOpacity);
    cancelAnimation(markScale);
    cancelAnimation(wipeScale);
    cancelAnimation(wipeOpacity);
    travelX.value = 0;
    travelY.value = 0;
    buttonOpacity.value = 1;
    labelOpacity.value = 1;
    formOpacity.value = 1;
    formShift.value = 0;
    rotation.value = 0;
    dash.value = RING_DASH_START;
    arcRotation.value = initialArcRotation();
    dotsOpacity.value = 1;
    markOpacity.value = 0;
    markScale.value = MARK_FROM_SCALE;
    wipeScale.value = 0;
    wipeOpacity.value = 0;
    wipeCover.value = WIPE_DIAMETER;
  }, [
    arcRotation,
    buttonOpacity,
    dash,
    dotsOpacity,
    formOpacity,
    formShift,
    labelOpacity,
    markOpacity,
    markScale,
    rotation,
    stopSpin,
    travelX,
    travelY,
    wipeCover,
    wipeOpacity,
    wipeScale,
    width,
  ]);

  const placeGhost = useCallback(
    (origin: ButtonOrigin) => {
      syncScreen();
      originX.value = origin.x;
      originY.value = origin.y;
      originW.value = origin.width;
      originH.value = origin.height;
      width.value = origin.width;
      travelX.value = 0;
      travelY.value = 0;
      buttonOpacity.value = 1;
      labelOpacity.value = 1;
      markOpacity.value = 0;
      markScale.value = MARK_FROM_SCALE;
      rotation.value = 0;
      dash.value = RING_DASH_START;
      arcRotation.value = initialArcRotation();
      dotsOpacity.value = 1;
      wipeScale.value = 0;
      wipeOpacity.value = 0;
      wipeCover.value = WIPE_DIAMETER;
      formOpacity.value = 1;
      formShift.value = 0;
    },
    [
      arcRotation,
      buttonOpacity,
      dash,
      dotsOpacity,
      formOpacity,
      formShift,
      labelOpacity,
      markOpacity,
      markScale,
      originH,
      originW,
      originX,
      originY,
      rotation,
      syncScreen,
      travelX,
      travelY,
      wipeCover,
      wipeOpacity,
      wipeScale,
      width,
    ],
  );

  const closeRing = useCallback(() => {
    stopSpin();
    const startAngle = rotation.value;
    const started = performance.now();
    let played = false;
    return new Promise<void>(resolve => {
      const step = (now: number) => {
        const progress = Math.min(1, (now - started) / CLOSE_MS);
        const frame = closeRingFrame(progress, startAngle);
        rotation.value = frame.angle;
        dash.value = frame.dash;
        arcRotation.value = frame.arcRotation;
        dotsOpacity.value = frame.dotsOpacity;
        if (!played && frame.playChime) {
          played = true;
          void playLoginChime();
          tap('light');
        }
        if (progress < 1) {
          rafId.current = requestAnimationFrame(step);
          return;
        }
        resolve();
      };
      rafId.current = requestAnimationFrame(step);
    });
  }, [arcRotation, dash, dotsOpacity, rotation, stopSpin]);

  const expandWipe = useCallback(async () => {
    syncScreen();
    const cover = wipeScaleForScreen(screenW.value, screenH.value) * WIPE_DIAMETER;
    wipeCover.value = cover;
    wipeOpacity.value = 1;
    wipeScale.value = WIPE_DIAMETER / cover;
    await nextFrame();
    wipeScale.value = withTiming(1, { duration: WIPE_MS, easing: wipeEase });
    await sleep(WIPE_MS);
  }, [screenH, screenW, syncScreen, wipeCover, wipeOpacity, wipeScale]);

  const fadeWipe = useCallback(async () => {
    wipeOpacity.value = withTiming(0, { duration: WIPE_FADE_MS });
    await sleep(WIPE_FADE_MS);
  }, [wipeOpacity]);

  const finishRun = useCallback(
    (id: number) => {
      setSessionHeld(false);
      setPhase('idle');
      lock.current = false;
      requestAnimationFrame(() => {
        if (runId.current === id) {
          resetHidden();
        }
      });
    },
    [resetHidden],
  );

  const runFromButton = useCallback(
    async ({ origin, label, reduceMotion: reduce, task }: RunFromButtonArgs) => {
      if (lock.current) {
        return 'busy';
      }
      if (!origin || reduce || reduceMotionRef.current) {
        return task();
      }

      const id = ++runId.current;
      lock.current = true;
      setSessionHeld(true);

      try {
        await nextFrame();
        const outcome = await task().catch(() => 'error' as const);
        if (outcome !== 'success') {
          return outcome;
        }

        setGhostLabel(label);
        await readOverlay();
        const localOrigin = {
          x: origin.x - overlayBox.current.x,
          y: origin.y - overlayBox.current.y,
          width: origin.width,
          height: origin.height,
        };
        placeGhost(localOrigin);
        setPhase('playing');
        await nextFrame();
        tap('light');
        await sleep(PRESS_DELAY_MS);
        width.value = withTiming(localOrigin.height, {
          duration: COLLAPSE_MS,
          easing: collapseEase,
        });
        labelOpacity.value = withTiming(0, { duration: LABEL_FADE_MS });
        formOpacity.value = withTiming(0, { duration: FORM_FADE_MS });
        formShift.value = withTiming(FORM_SHIFT, { duration: FORM_FADE_MS });
        await sleep(COLLAPSE_HOLD_MS);

        syncScreen();
        const delta = travelToCenter(localOrigin, screenW.value, screenH.value);
        travelX.value = withTiming(delta.x, { duration: TRAVEL_MS, easing: travelEase });
        travelY.value = withTiming(delta.y, { duration: TRAVEL_MS, easing: travelEase });
        await sleep(TRAVEL_MS);

        buttonOpacity.value = withTiming(0, { duration: BUTTON_FADE_MS });
        markOpacity.value = 0.4;
        markScale.value = MARK_FROM_SCALE;
        await nextFrame();
        markOpacity.value = withTiming(1, { duration: MARK_IN_MS, easing: popEase });
        markScale.value = withTiming(1, { duration: MARK_IN_MS, easing: popEase });
        startSpin();
        const spinStarted = Date.now();
        const hold = waitRemaining(spinStarted, MIN_SPIN_MS, Date.now());
        if (hold > 0) {
          await sleep(hold);
        }
        await closeRing();
        await sleep(AFTER_CLOSE_MS);
        markScale.value = withSequence(
          withTiming(PULSE_SCALE, { duration: PULSE_MS / 2 }),
          withTiming(1, { duration: PULSE_MS / 2 }),
        );
        await sleep(BEFORE_WIPE_MS);
        await expandWipe();
        markOpacity.value = 0;
        buttonOpacity.value = 0;
        setSessionHeld(false);
        await nextFrame();
        await nextFrame();
        await fadeWipe();
        return 'success';
      } finally {
        if (runId.current === id) {
          finishRun(id);
        }
      }
    },
    [
      buttonOpacity,
      closeRing,
      expandWipe,
      fadeWipe,
      finishRun,
      formOpacity,
      formShift,
      labelOpacity,
      markOpacity,
      markScale,
      placeGhost,
      readOverlay,
      screenH,
      screenW,
      startSpin,
      syncScreen,
      travelX,
      travelY,
      width,
    ],
  );

  const playEntrance = useCallback(
    async (task: () => Promise<'success' | 'setup'>) => {
      if (lock.current) {
        return 'busy' as const;
      }
      const id = ++runId.current;
      lock.current = true;
      setSessionHeld(true);
      try {
        await readOverlay();
        await nextFrame();
        const outcome = await task();
        if (outcome !== 'success' || reduceMotionRef.current) {
          return outcome;
        }
        setPhase('playing');
        void playLoginChime();
        tap('light');
        await nextFrame();
        await expandWipe();
        setSessionHeld(false);
        await nextFrame();
        await nextFrame();
        await fadeWipe();
        return 'success';
      } finally {
        if (runId.current === id) {
          finishRun(id);
        }
      }
    },
    [expandWipe, fadeWipe, finishRun, readOverlay],
  );

  const formStyle = useAnimatedStyle(() => ({
    opacity: formOpacity.value,
    transform: [{ translateY: formShift.value }],
  }));

  const ghostStyle = useAnimatedStyle(() => ({
    left: originX.value,
    top: originY.value,
    width: width.value,
    height: originH.value,
    borderRadius: originH.value / 2,
    opacity: buttonOpacity.value,
    transform: [
      { translateX: (originW.value - width.value) / 2 + travelX.value },
      { translateY: travelY.value },
    ],
  }));

  const labelStyle = useAnimatedStyle(() => ({
    opacity: labelOpacity.value,
  }));

  const markStyle = useAnimatedStyle(() => ({
    left: screenW.value / 2 - MARK_SIZE / 2,
    top: screenH.value / 2 - MARK_SIZE / 2,
    opacity: markOpacity.value,
    transform: [{ scale: markScale.value }, { rotate: `${rotation.value}deg` }],
  }));

  const wipeStyle = useAnimatedStyle(() => ({
    width: wipeCover.value,
    height: wipeCover.value,
    borderRadius: wipeCover.value / 2,
    left: screenW.value / 2 - wipeCover.value / 2,
    top: screenH.value / 2 - wipeCover.value / 2,
    opacity: wipeOpacity.value,
    transform: [{ scale: wipeScale.value }],
  }));

  const value = useMemo<LoginTransitionValue>(
    () => ({
      phase,
      sessionHeld,
      buttonHidden: phase !== 'idle',
      formStyle,
      runFromButton,
      playEntrance,
    }),
    [formStyle, phase, playEntrance, runFromButton, sessionHeld],
  );

  return (
    <LoginTransitionContext.Provider value={value}>
      <View style={styles.fill}>
        {children}
        <View
          ref={overlayRef}
          pointerEvents={phase === 'idle' ? 'none' : 'auto'}
          accessibilityViewIsModal={phase !== 'idle'}
          style={styles.overlay}>
          {phase !== 'idle' ? (
            <>
              <Animated.View style={[styles.ghost, ghostStyle]}>
                <Animated.Text style={[styles.label, labelStyle]}>{ghostLabel}</Animated.Text>
              </Animated.View>
              <Animated.View
                style={[styles.mark, markStyle]}
                accessibilityRole="progressbar"
                accessibilityLabel={i18n.t('LOGIN.LOGIN_LOADING')}>
                <LoginMark dash={dash} arcRotation={arcRotation} dotsOpacity={dotsOpacity} />
              </Animated.View>
              <Animated.View pointerEvents="none" style={[styles.wipe, wipeStyle]} />
            </>
          ) : null}
        </View>
      </View>
    </LoginTransitionContext.Provider>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 30,
  },
  ghost: {
    position: 'absolute',
    backgroundColor: LOGIN_GREEN,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  label: {
    color: '#0C0C0C',
    fontSize: 16,
    lineHeight: 20,
    fontFamily: 'Inter-600-20',
  },
  mark: {
    position: 'absolute',
    width: MARK_SIZE,
    height: MARK_SIZE,
  },
  wipe: {
    position: 'absolute',
    backgroundColor: LOGIN_GREEN,
  },
});
