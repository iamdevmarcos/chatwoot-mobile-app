import React from 'react';
import { Platform, Text } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';

import { MyDayButton } from '../components/MyDayButton';

jest.mock('@react-native-community/blur', () => ({ BlurView: 'BlurView' }));
jest.mock('expo-glass-effect', () => ({
  GlassView: 'GlassView',
  isGlassEffectAPIAvailable: () => false,
  isLiquidGlassAvailable: () => false,
}));
jest.mock('react-native-reanimated', () => ({
  __esModule: true,
  default: { View: 'AnimatedView' },
  Easing: { out: jest.fn(), cubic: jest.fn() },
  interpolate: () => 1,
  useAnimatedStyle: (style: () => object) => style(),
  useSharedValue: (value: number) => ({ value }),
  withTiming: (value: number) => value,
}));
jest.mock('@/i18n', () => ({ t: (key: string) => key }));
jest.mock('@/screens/chats/chatsPalette', () => ({
  useChatsPalette: () => ({ isDark: false, ink: '#0C0C0C', canvas: '#FFFFFF' }),
}));
jest.mock('@/screens/crm/components/crmIcons', () => ({ AlertIcon: 'Alert', CheckIcon: 'Check' }));
jest.mock('@/screens/crm/components/crmUi', () => ({ CRM_TONES: {} }));

const blurView = 'BlurView' as unknown as React.ComponentType;

describe('MyDayButton', () => {
  const { OS } = Platform;
  afterEach(() => {
    Platform.OS = OS;
  });

  it('keeps its content inside the blur on Android and opens on press', () => {
    Platform.OS = 'android';
    const onPress = jest.fn();
    let tree!: TestRenderer.ReactTestRenderer;
    act(() => {
      tree = TestRenderer.create(
        <MyDayButton count={120} failed={false} compact={false} onPress={onPress} />,
      );
    });

    const texts = tree.root.findByType(blurView).findAllByType(Text);
    expect(texts.map(text => text.props.children)).toEqual(['MY_DAY.TITLE', '99+']);

    act(() => tree.root.findByProps({ accessibilityRole: 'button' }).props.onPress());
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
