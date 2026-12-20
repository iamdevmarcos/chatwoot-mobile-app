import React from 'react';
import { Text } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';

import { PeriodSegment } from '../PeriodSegment';

jest.mock('@/theme/useTailwind', () => ({
  useTailwind: () => ({
    style: () => ({}),
    color: () => '#374151',
    isDark: false,
  }),
}));
jest.mock('@/screens/chats/chatsPalette', () => ({
  useChatsPalette: () => ({
    field: '#F2F2F7',
    muted: '#5C5C5C',
    isDark: false,
  }),
}));
jest.mock('@/i18n', () => ({ t: (key: string) => key }));
jest.mock('../crmIcons', () => ({ CalendarIcon: 'CalendarIcon' }));
jest.mock('../crmUi', () => ({
  CRM_TONES: { neon: '#70F250', neonInk: '#0C0C0C' },
}));

const renderSegment = () => {
  let renderer!: TestRenderer.ReactTestRenderer;
  act(() => {
    renderer = TestRenderer.create(
      <PeriodSegment
        periods={['last_7', 'last_30', 'month', 'last_90']}
        value="month"
        customActive={false}
        onChange={jest.fn()}
        onCustom={jest.fn()}
      />,
    );
  });
  return renderer;
};

describe('PeriodSegment', () => {
  it('renders period labels at 14pt', () => {
    const renderer = renderSegment();
    const labels = renderer.root.findAllByType(Text);
    expect(labels.length).toBeGreaterThan(0);
    labels.forEach(label => {
      expect(label.props.style.fontSize).toBe(14);
    });
  });

  it('does not keep the previous 14.5pt size', () => {
    const renderer = renderSegment();
    const labels = renderer.root.findAllByType(Text);
    labels.forEach(label => {
      expect(label.props.style.fontSize).not.toBe(14.5);
    });
  });
});
