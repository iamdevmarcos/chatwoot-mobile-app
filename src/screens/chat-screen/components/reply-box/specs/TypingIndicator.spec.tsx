import React from 'react';
import { StyleSheet } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';

import { tailwind } from '@/theme';

import { TypingIndicator } from '../TypingIndicator';

jest.mock('expo-image', () => ({ Image: 'Image' }));
jest.mock('@/theme/useTailwind', () => ({
  useTailwind: () => jest.requireActual<typeof import('@/theme')>('@/theme').tailwind,
}));

describe('TypingIndicator', () => {
  it('takes its own space instead of covering the conversation, and lets touches through', async () => {
    let tree!: TestRenderer.ReactTestRenderer;
    await act(async () => {
      tree = TestRenderer.create(<TypingIndicator typingText="Cria está digitando" />);
    });
    const { style, pointerEvents } = tree.root.findAll(
      node => node.props.testID === 'typing-indicator',
    )[0].props;
    expect(tailwind.style('absolute')).toEqual({ position: 'absolute' });
    expect(StyleSheet.flatten(style).position).toBeUndefined();
    expect(pointerEvents).toBe('none');
    await act(async () => tree.unmount());
  });
});
