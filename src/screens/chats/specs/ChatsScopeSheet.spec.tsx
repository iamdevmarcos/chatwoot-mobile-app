import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';

import type { Account } from '@/types/Account';

import { ChatsScopeSheet } from '../ChatsScopeSheet';
import {
  type ConversationScope,
  EMPTY_SCOPE,
  type FilterChannel,
} from '../conversationListFilters';

const mockDismiss = jest.fn();

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 20, left: 0, right: 0 }),
}));
jest.mock('@/theme/useTailwind', () => ({
  useTailwind: () => ({ style: () => ({}), color: () => '#374151', isDark: false }),
}));
jest.mock('@/i18n', () => ({ t: (key: string) => key }));
jest.mock('@/screens/crm/components/crmUi', () => ({
  CRM_TONES: { neon: '#70F250' },
  CrmButton: 'CrmButton',
  ScalePressable: 'ScalePressable',
}));
jest.mock('@/screens/chats/FilterChannelIcon', () => ({ FilterChannelIcon: 'FilterChannelIcon' }));
jest.mock('@/screens/settings/account-switcher/AccountMark', () => ({
  AccountMark: 'AccountMark',
}));
jest.mock('@/components-next/common/sheet/Sheet', () => {
  const ReactRuntime = jest.requireActual<typeof import('react')>('react');
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  const Sheet = ReactRuntime.forwardRef(
    (
      props: { header?: React.ReactNode; children?: React.ReactNode; onDismiss?: () => void },
      ref: React.Ref<{ present: () => void; dismiss: () => void; resize: () => void }>,
    ) => {
      ReactRuntime.useImperativeHandle(ref, () => ({
        present: jest.fn(),
        dismiss: mockDismiss,
        resize: jest.fn(),
      }));
      return (
        <View testID="sheet" {...props}>
          {props.header}
          {props.children}
        </View>
      );
    },
  );
  return { Sheet };
});

const account = (id: number): Account => ({
  active_at: '',
  auto_offline: false,
  availability: 'online',
  availability_status: 'online',
  id,
  name: `Conta ${id}`,
  permissions: [],
  role: 'agent',
  status: 'active',
});

const channel = (id: string): FilterChannel => ({
  id,
  name: `Canal ${id}`,
  mark: 'phone',
  channelType: 'Channel::Whatsapp',
  medium: '',
  officialWhatsAppApi: false,
});

const LABELS = [
  { id: 'quente', name: 'quente', color: '#D85A30' },
  { id: 'lead', name: 'lead', color: '#378ADD' },
];

const setup = (
  overrides: Partial<{
    workspaces: Account[];
    channels: FilterChannel[];
    labels: typeof LABELS;
    scope: ConversationScope;
  }> = {},
) => {
  const onApply = jest.fn();
  const sheetRef = { current: null };
  const element = (activeAccountId: number) => (
    <ChatsScopeSheet
      sheetRef={sheetRef}
      accountName="Conta 1"
      workspaces={[account(1)]}
      activeAccountId={activeAccountId}
      channels={[channel('7'), channel('8')]}
      labels={LABELS}
      scope={EMPTY_SCOPE}
      onApply={onApply}
      onPickAccount={jest.fn()}
      onManage={jest.fn()}
      {...overrides}
    />
  );
  let renderer!: TestRenderer.ReactTestRenderer;
  act(() => {
    renderer = TestRenderer.create(element(1));
  });
  const find = (testID: string) =>
    renderer.root.findAll(
      node => node.props.testID === testID && typeof node.props.onPress === 'function',
    );
  return {
    onApply,
    find,
    press: (testID: string) => act(() => find(testID)[0].props.onPress()),
    dismiss: () =>
      act(() => renderer.root.findAllByProps({ testID: 'sheet' })[0].props.onDismiss()),
    switchTo: (id: number) => act(() => renderer.update(element(id))),
  };
};

describe('ChatsScopeSheet', () => {
  beforeEach(() => mockDismiss.mockClear());

  it('applies channel and labels together only when asked', () => {
    const sheet = setup();
    sheet.press('scope-channel-7');
    sheet.press('scope-label-quente');
    sheet.press('scope-label-lead');
    expect(sheet.onApply).not.toHaveBeenCalled();
    sheet.press('scope-apply');
    expect(sheet.onApply).toHaveBeenCalledTimes(1);
    expect(sheet.onApply).toHaveBeenCalledWith({
      channelId: '7',
      labelIds: ['quente', 'lead'],
      unattended: false,
    });
    expect(mockDismiss).toHaveBeenCalledTimes(1);
  });

  it('discards the choices when closed without applying', () => {
    const sheet = setup();
    sheet.press('scope-label-lead');
    sheet.press('scope-close');
    sheet.dismiss();
    expect(sheet.onApply).not.toHaveBeenCalled();
    sheet.press('scope-apply');
    expect(sheet.onApply).toHaveBeenCalledWith(EMPTY_SCOPE);
  });

  it('clears channel and labels but keeps the unattended filter', () => {
    const sheet = setup({ scope: { channelId: '7', labelIds: ['lead'], unattended: true } });
    sheet.press('scope-clear');
    sheet.press('scope-apply');
    expect(sheet.onApply).toHaveBeenCalledWith({ ...EMPTY_SCOPE, unattended: true });
  });

  it('does not offer another account when there is only one', () => {
    expect(setup().find('scope-switch-account')).toHaveLength(0);
  });

  it('lists the accounts after asking to switch', () => {
    const sheet = setup({ workspaces: [account(1), account(2)] });
    expect(sheet.find('account-sheet-row-2')).toHaveLength(0);
    sheet.press('scope-switch-account');
    expect(sheet.find('account-sheet-row-2').length).toBeGreaterThan(0);
    expect(sheet.find('scope-channel-7')).toHaveLength(0);
  });

  it('opens on the accounts when there is no channel or label to choose', () => {
    const sheet = setup({ workspaces: [account(1), account(2)], channels: [], labels: [] });
    expect(sheet.find('account-sheet-row-2').length).toBeGreaterThan(0);
    expect(sheet.find('scope-back')).toHaveLength(0);
  });

  it('drops labels picked before switching to another account', () => {
    const sheet = setup({ workspaces: [account(1), account(2)] });
    sheet.press('scope-label-lead');
    sheet.switchTo(2);
    sheet.press('scope-apply');
    expect(sheet.onApply).toHaveBeenCalledWith(EMPTY_SCOPE);
  });
});
