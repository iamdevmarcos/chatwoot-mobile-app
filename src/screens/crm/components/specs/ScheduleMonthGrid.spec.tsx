import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';

import { ScheduleMonthGrid } from '../ScheduleMonthGrid';

jest.mock('@/theme/useTailwind', () => ({
  useTailwind: () => ({
    style: () => ({}),
    isDark: false,
  }),
}));
jest.mock('@/screens/chats/chatsPalette', () => ({
  useChatsPalette: () => ({
    ink: '#0C0C0C',
    canvas: '#FFFFFF',
    muted: '#5C5C5C',
    hairline: '#E6E6E6',
    isDark: false,
  }),
}));

const now = new Date(2026, 11, 20);
const anchor = new Date(2026, 11, 1);

const renderGrid = (selectedStart: string, selectedEnd: string) => {
  let renderer: TestRenderer.ReactTestRenderer | undefined;
  act(() => {
    renderer = TestRenderer.create(
      <ScheduleMonthGrid
        anchor={anchor}
        records={[]}
        selectedStart={selectedStart}
        selectedEnd={selectedEnd}
        now={now}
        locale="pt-BR"
        onSelectDay={jest.fn()}
      />,
    );
  });
  return renderer as TestRenderer.ReactTestRenderer;
};

describe('ScheduleMonthGrid', () => {
  it('marks a single selected day as a circle', () => {
    const renderer = renderGrid('2026-12-08', '2026-12-08');
    const mark = renderer.root.findByProps({ testID: 'crm-schedule-mark-2026-12-08' });
    expect(mark.props.style).toEqual(
      expect.objectContaining({
        width: 32,
        height: 32,
        borderRadius: 16,
        overflow: 'hidden',
        backgroundColor: '#0C0C0C',
      }),
    );
    expect(renderer.root.findAllByProps({ testID: 'crm-schedule-range-2026-12-08' })).toHaveLength(
      0,
    );
  });

  it('connects a start and end day with a range track behind the circles', () => {
    const renderer = renderGrid('2026-12-08', '2026-12-09');
    expect(
      renderer.root.findByProps({ testID: 'crm-schedule-mark-2026-12-08' }).props.style,
    ).toEqual(expect.objectContaining({ borderRadius: 16, overflow: 'hidden' }));
    expect(
      renderer.root.findByProps({ testID: 'crm-schedule-range-2026-12-08' }).props.style,
    ).toEqual(expect.objectContaining({ left: '50%', right: 0 }));
    expect(
      renderer.root.findByProps({ testID: 'crm-schedule-range-2026-12-09' }).props.style,
    ).toEqual(expect.objectContaining({ left: 0, right: '50%' }));
  });
});
