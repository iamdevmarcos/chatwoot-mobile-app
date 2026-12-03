import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { Text } from 'react-native';

import { ReplyWindowClosed, ReplyWindowCountdown } from '../ReplyWindowCountdown';
import { useAppDispatch } from '@/hooks';
import { closeReplyWindow } from '@/store/conversation/conversationSlice';

jest.mock('react-native-reanimated', () => {
  const { View } = jest.requireActual('react-native');
  return {
    __esModule: true,
    default: { View },
    FadeIn: { duration: () => ({}) },
    FadeOut: { duration: () => ({}) },
  };
});

jest.mock('@/store/conversation/conversationSlice', () => ({
  closeReplyWindow: (conversationId: number) => ({
    type: 'conversation/closeReplyWindow',
    payload: conversationId,
  }),
}));

jest.mock('@/hooks', () => ({ useAppDispatch: jest.fn() }));
jest.mock('@/theme/useTailwind', () => ({
  useTailwind: () => ({
    style: () => ({}),
    color: () => '#374151',
    isDark: false,
  }),
}));
jest.mock('react-native-svg', () => {
  const Mock = ({ children }: { children?: React.ReactNode }) => children ?? null;
  return { __esModule: true, default: Mock, Circle: Mock, Path: Mock, Rect: Mock };
});

const NOW = Date.parse('2026-12-03T06:00:00Z');
const texts = (renderer: TestRenderer.ReactTestRenderer) =>
  renderer.root
    .findAllByType(Text)
    .map(node =>
      Array.isArray(node.props.children)
        ? node.props.children
            .map((child: unknown) => (typeof child === 'string' ? child : ''))
            .join('')
        : String(node.props.children),
    );

describe('ReplyWindowCountdown', () => {
  const dispatch = jest.fn();

  beforeEach(() => {
    dispatch.mockClear();
    (useAppDispatch as jest.Mock).mockReturnValue(dispatch);
    jest.useFakeTimers();
    jest.setSystemTime(NOW);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('shows the chip and the detail card after a tap', () => {
    const expiresAt = Math.floor(NOW / 1000) + 14 * 3600 + 3 * 60 + 17;
    let renderer!: TestRenderer.ReactTestRenderer;
    act(() => {
      renderer = TestRenderer.create(
        <ReplyWindowCountdown conversationId={7} expiresAt={expiresAt} />,
      );
    });

    expect(texts(renderer)).toEqual(['14h']);

    act(() => {
      renderer.root.findByProps({ accessibilityRole: 'button' }).props.onPress();
    });

    const shown = texts(renderer).join(' ');
    expect(shown).toContain('14h');
    expect(shown).toContain('A janela de resposta fecha em 14h 03min 17s (às');
    const message = renderer.root
      .findAllByType(Text)
      .find(node => String(node.props.children).includes('fecha em'));
    expect(message?.parent?.props.style).toEqual(expect.objectContaining({ position: 'absolute' }));
    expect(dispatch).not.toHaveBeenCalled();
  });

  it('closes the window when the time has already passed', () => {
    const expiresAt = Math.floor(NOW / 1000) - 5;
    act(() => {
      TestRenderer.create(<ReplyWindowCountdown conversationId={7} expiresAt={expiresAt} />);
    });

    expect(dispatch).toHaveBeenCalledWith(closeReplyWindow(7));
  });
});

describe('ReplyWindowClosed', () => {
  it('offers the approved template when the window is closed', () => {
    const onSendTemplate = jest.fn();
    let renderer!: TestRenderer.ReactTestRenderer;
    act(() => {
      renderer = TestRenderer.create(<ReplyWindowClosed onSendTemplate={onSendTemplate} />);
    });

    expect(texts(renderer).join(' ')).toContain('Janela fechada');
    act(() => {
      renderer.root.findByProps({ accessibilityRole: 'button' }).props.onPress();
    });
    expect(onSendTemplate).toHaveBeenCalledTimes(1);
  });
});
