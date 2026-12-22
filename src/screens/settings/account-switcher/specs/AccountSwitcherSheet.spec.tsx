import React from 'react';
import { ScrollView } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';

import type { Account } from '@/types/Account';

import { AccountSwitcherSheet } from '../AccountSwitcherSheet';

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
jest.mock('@/i18n', () => ({ t: (key: string) => key }));
jest.mock('../AccountMark', () => ({ AccountMark: 'AccountMark' }));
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
        <View testID="account-switcher-sheet" {...props}>
          {props.header}
          {props.children}
        </View>
      );
    },
  );
  return { Sheet };
});

const account = (id: number, name = `Conta ${id}`): Account => ({
  active_at: '',
  auto_offline: false,
  availability: 'online',
  availability_status: 'online',
  id,
  name,
  permissions: [],
  role: 'administrator',
  status: 'active',
});

const accountsUpTo = (count: number) =>
  Array.from({ length: count }, (_, index) => account(index + 1));

const renderSheet = (workspaces: Account[]) => {
  let renderer!: TestRenderer.ReactTestRenderer;
  act(() => {
    renderer = TestRenderer.create(
      <AccountSwitcherSheet
        sheetRef={{ current: null }}
        workspaces={workspaces}
        activeAccountId={1}
        onPick={jest.fn()}
        onManage={jest.fn()}
      />,
    );
  });
  return renderer;
};

describe('AccountSwitcherSheet', () => {
  it('hugs the list height when there are few accounts', () => {
    const renderer = renderSheet(accountsUpTo(1));
    const sheet = renderer.root.findByProps({ testID: 'account-switcher-sheet' });
    expect(sheet.props.autoSize).toBe(true);
    expect(sheet.props.scrollable).toBeFalsy();
    expect(renderer.root.findAllByType(ScrollView)).toHaveLength(0);
  });

  it('caps and scrolls the sheet when the account list is long', () => {
    const renderer = renderSheet(accountsUpTo(8));
    const sheet = renderer.root.findByProps({ testID: 'account-switcher-sheet' });
    expect(sheet.props.autoSize).toBeFalsy();
    expect(sheet.props.scrollable).toBe(true);
    expect(sheet.props.maxHeight).toBe(0.72);
    expect(renderer.root.findAllByType(ScrollView).length).toBeGreaterThan(0);
  });

  it('lists accounts alphabetically without lifting the active one', () => {
    const renderer = renderSheet([
      account(1, 'EMC LTDA'),
      account(2, 'honda'),
      account(3, '10. Loja'),
      account(4, '2. Loja'),
      account(5, 'Ágil'),
    ]);
    const marks = renderer.root.findAll(node => String(node.type) === 'AccountMark');
    expect(marks.map(mark => mark.props.name)).toEqual([
      '2. Loja',
      '10. Loja',
      'Ágil',
      'EMC LTDA',
      'honda',
    ]);
  });
});
