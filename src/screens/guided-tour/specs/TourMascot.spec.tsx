import React from 'react';
import { StyleSheet } from 'react-native';
import renderer, { act, type ReactTestRenderer } from 'react-test-renderer';

import { TOUR_MOVE_MS } from '../guidedTour';
import type { MascotPlacement } from '../guidedTour';
import { TourMascot } from '../TourMascot';

jest.mock('react-native-reanimated', () => {
  const { View } = jest.requireActual('react-native');
  return {
    __esModule: true,
    default: { View },
    Easing: { inOut: () => undefined, cubic: undefined, quad: undefined },
    useAnimatedStyle: (build: () => object) => build(),
    useSharedValue: (value: number) => jest.requireActual('react').useRef({ value }).current,
    withRepeat: (value: number) => value,
    withTiming: (value: number) => value,
  };
});
jest.mock('expo-image', () => ({ Image: 'PoseImage' }));

const POSE_ORDER = ['arms-crossed', 'running', 'thumbs-up'];
const start: MascotPlacement = { centerX: 100, feetY: 400, height: 190 };

let tree: ReactTestRenderer;

const visiblePose = () =>
  POSE_ORDER[
    tree.root
      .findAll(node => String(node.type) === 'PoseImage')
      .findIndex(node => StyleSheet.flatten(node.props.style).opacity === 1)
  ];
const place = (placement: MascotPlacement) =>
  act(async () => {
    const element = <TourMascot placement={placement} pose="arms-crossed" />;
    if (tree) tree.update(element);
    else tree = renderer.create(element);
  });
const wait = (duration: number) => act(async () => jest.advanceTimersByTime(duration));

describe('TourMascot', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('runs to a new place and stops there, even if the place is adjusted on the way', async () => {
    await place(start);
    expect(visiblePose()).toBe('running');
    await wait(TOUR_MOVE_MS);
    expect(visiblePose()).toBe('arms-crossed');

    await place({ ...start, centerX: 300 });
    await place({ ...start, centerX: 300, feetY: 404 });
    expect(visiblePose()).toBe('running');
    await wait(TOUR_MOVE_MS);
    expect(visiblePose()).toBe('arms-crossed');
  });
});
