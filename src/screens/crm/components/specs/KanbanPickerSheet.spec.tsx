import React from 'react';
import { ScrollView } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';

import { KanbanPickerSheet, type KanbanChoice } from '../DashboardFilters';

jest.mock('@react-native-community/datetimepicker', () => ({
  __esModule: true,
  default: 'DateTimePicker',
  DateTimePickerAndroid: { open: jest.fn() },
}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 20, left: 0, right: 0 }),
}));
jest.mock('@/theme/useTailwind', () => ({
  useTailwind: () => ({
    style: () => ({}),
    color: () => '#374151',
    isDark: false,
  }),
}));
jest.mock('@/screens/chats/chatsPalette', () => ({
  useChatsPalette: () => ({
    mist: '#EEEEEE',
    ink: '#0C0C0C',
    muted: '#5C5C5C',
    check: '#083F3A',
    field: '#F2F2F7',
    hairline: '#E6E6E6',
    isDark: false,
  }),
}));
jest.mock('@/i18n', () => ({ t: (key: string) => key }));
jest.mock('@/svg-icons/common/BadgeCheck', () => ({ BadgeCheckIcon: 'BadgeCheckIcon' }));
jest.mock('../crmUi', () => ({
  CRM_TONES: { error: '#C9251B' },
  CrmButton: 'CrmButton',
  SheetTitle: 'SheetTitle',
}));
jest.mock('@/components-next/common/sheet/Sheet', () => {
  const ReactRuntime = jest.requireActual<typeof import('react')>('react');
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  const Sheet = ReactRuntime.forwardRef(
    (
      props: {
        header?: React.ReactNode;
        children?: React.ReactNode;
        autoSize?: boolean;
        scrollable?: boolean;
        maxHeight?: number;
      },
      ref: React.Ref<{ present: () => void; dismiss: () => void; resize: () => void }>,
    ) => {
      ReactRuntime.useImperativeHandle(ref, () => ({
        present: jest.fn(),
        dismiss: jest.fn(),
        resize: jest.fn(),
      }));
      return (
        <View testID="kanban-picker-sheet" {...props}>
          {props.header}
          {props.children}
        </View>
      );
    },
  );
  return { Sheet };
});

const inboxes = (count: number): KanbanChoice[] =>
  Array.from({ length: count }, (_, index) => ({
    id: index + 1,
    name: `Kanban ${index + 1}`,
  }));

const renderPicker = (count: number) => {
  let renderer!: TestRenderer.ReactTestRenderer;
  act(() => {
    renderer = TestRenderer.create(
      <KanbanPickerSheet
        sheetRef={{ current: null }}
        inboxes={inboxes(count)}
        activeInboxId={null}
        onPick={jest.fn()}
      />,
    );
  });
  return renderer;
};

describe('KanbanPickerSheet', () => {
  it('hugs the list height when the kanban options fit on screen', () => {
    const renderer = renderPicker(6);
    const sheet = renderer.root.findByProps({ testID: 'kanban-picker-sheet' });
    expect(sheet.props.autoSize).toBe(true);
    expect(sheet.props.scrollable).toBeFalsy();
    expect(renderer.root.findAllByType(ScrollView)).toHaveLength(0);
  });

  it('caps and scrolls the sheet when the kanban list is long', () => {
    const renderer = renderPicker(8);
    const sheet = renderer.root.findByProps({ testID: 'kanban-picker-sheet' });
    expect(sheet.props.autoSize).toBeFalsy();
    expect(sheet.props.scrollable).toBe(true);
    expect(sheet.props.maxHeight).toBe(0.72);
    expect(renderer.root.findAllByType(ScrollView).length).toBeGreaterThan(0);
  });
});
