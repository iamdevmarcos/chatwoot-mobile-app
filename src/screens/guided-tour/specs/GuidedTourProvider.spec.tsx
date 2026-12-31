import React from 'react';
import { Pressable, Text } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import renderer, { act, type ReactTestRenderer } from 'react-test-renderer';

import type { GuidedTourStep } from '../guidedTour';
import { useGuidedTour, useTourSample } from '../GuidedTourContext';
import { GuidedTourProvider } from '../GuidedTourProvider';
import { GUIDED_TOUR_STORAGE_KEY } from '../guidedTourStorage';

const SETTLE_MS = 2000;
const TICK_MS = 100;

let tree: ReactTestRenderer;
const mockNavigate = jest.fn();
const mockNavigation = { navigate: mockNavigate };
let mockFocused = true;
const mockSteps: GuidedTourStep[] = [
  { id: 'welcome', chapter: 'conversations', copy: 'WELCOME' },
  { id: 'kanban-card', chapter: 'kanban', copy: 'KANBAN_CARD', target: 'kanban-card' },
  { id: 'last', chapter: 'settings', copy: 'SETTINGS_HELP' },
];

jest.mock('@react-navigation/native', () => ({
  useIsFocused: () => mockFocused,
  useNavigation: () => mockNavigation,
}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('../useGuidedTourSteps', () => ({ useGuidedTourSteps: () => mockSteps }));
jest.mock('../GestureDemo', () => ({ GestureDemo: () => null }));
jest.mock('../GuidedTourOverlay', () => {
  const { Pressable: Press, Text: Label, View } = jest.requireActual('react-native');
  return {
    GuidedTourOverlay: ({
      shown,
      onNext,
      onSkip,
      overlayRef,
    }: {
      shown: { step: { id: string } } | null;
      onNext: () => void;
      onSkip: () => void;
      overlayRef: { current: unknown };
    }) => {
      overlayRef.current = {
        measureInWindow: (done: (...rect: number[]) => void) => done(0, 0, 400, 800),
      };
      return (
        <View testID="guided-tour">
          <Label>{shown?.step.id}</Label>
          <Press testID="next" onPress={onNext} />
          <Press testID="skip" onPress={onSkip} />
        </View>
      );
    },
  };
});

const Replay = () => {
  const { start } = useGuidedTour();
  const sampling = useTourSample();
  return (
    <Pressable testID="replay" onPress={start}>
      <Text>{sampling ? 'sample data' : 'real data'}</Text>
    </Pressable>
  );
};

const byId = (testID: string) => tree.root.findAll(node => node.props.testID === testID);
const press = (testID: string) => act(async () => byId(testID)[0].props.onPress());
const shownStep = () => tree.root.findAllByType(Text).map(node => node.props.children);
const settle = async () => {
  for (let elapsed = 0; elapsed < SETTLE_MS; elapsed += TICK_MS) {
    await act(async () => {
      jest.advanceTimersByTime(TICK_MS);
      await Promise.resolve();
    });
  }
};

const open = async () => {
  await act(async () => {
    tree = renderer.create(
      <GuidedTourProvider>
        <Replay />
      </GuidedTourProvider>,
    );
  });
  await settle();
};

describe('GuidedTourProvider', () => {
  beforeEach(async () => {
    jest.useFakeTimers({ doNotFake: ['nextTick', 'setImmediate', 'queueMicrotask'] });
    await AsyncStorage.clear();
    mockNavigate.mockClear();
    mockFocused = true;
  });

  afterEach(async () => {
    await act(async () => tree.unmount());
    jest.useRealTimers();
  });

  it('opens by itself on the first access and stays closed after being skipped', async () => {
    await open();
    expect(shownStep()).toContain('welcome');

    await press('skip');
    await settle();

    expect(byId('guided-tour')).toHaveLength(0);
    expect(await AsyncStorage.getItem(GUIDED_TOUR_STORAGE_KEY)).toBe('yes');
  });

  it('jumps over the kanban without a board and returns to the first tab at the end', async () => {
    await open();
    await press('next');
    await settle();
    expect(shownStep()).toContain('last');

    await press('next');
    await settle();

    expect(byId('guided-tour')).toHaveLength(0);
    expect(mockNavigate).toHaveBeenLastCalledWith(
      'Tab',
      expect.objectContaining({ screen: 'Conversations' }),
    );
  });

  it('shows sample data during the tour and the real data once it is skipped', async () => {
    await open();
    expect(shownStep()).toContain('sample data');

    await press('skip');
    await settle();

    expect(shownStep()).toContain('real data');
  });

  it('does not open again once seen, but can be replayed', async () => {
    await AsyncStorage.setItem(GUIDED_TOUR_STORAGE_KEY, 'yes');
    await open();
    expect(byId('guided-tour')).toHaveLength(0);

    await press('replay');
    await settle();

    expect(shownStep()).toContain('welcome');
  });

  it('waits while another screen, such as a chat opened by a push, is on top', async () => {
    mockFocused = false;
    await open();

    expect(byId('guided-tour')).toHaveLength(0);
  });
});
