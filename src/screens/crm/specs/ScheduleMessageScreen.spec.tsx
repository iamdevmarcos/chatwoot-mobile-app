import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';

import ScheduleMessageScreen from '../ScheduleMessageScreen';
import { fetchScheduleMessage } from '../crmService';
import { rememberSchedules } from '../scheduleCache';
import type { ScheduleMessage } from '../crmTypes';

const paletteState = { isDark: false };

jest.mock('react-native-reanimated', () => {
  const { View, Text } = jest.requireActual('react-native');
  return { __esModule: true, default: { View, Text } };
});
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('@/theme/useTailwind', () => ({
  useTailwind: () => ({
    style: () => ({}),
    isDark: paletteState.isDark,
  }),
}));
jest.mock('@/screens/chats/chatsPalette', () => ({
  useChatsPalette: () => ({
    canvas: paletteState.isDark ? '#111113' : '#FFFFFF',
    ink: paletteState.isDark ? '#F2F2F2' : '#0C0C0C',
    muted: '#5C5C5C',
    subtle: '#767676',
    hairline: '#E6E6E6',
    field: '#F2F2F7',
    check: '#083F3A',
    isDark: paletteState.isDark,
  }),
}));
jest.mock('@/i18n', () => ({
  t: (key: string) => key,
  locale: 'pt_BR',
}));
jest.mock('@/utils', () => ({
  useTabBarHeight: () => 0,
  useSideTabBarLayout: () => null,
}));
jest.mock('@/utils/toastUtils', () => ({ showToast: jest.fn() }));
jest.mock('@/context', () => ({
  useSideToolbar: () => false,
}));
jest.mock('@/components-next/side-toolbar', () => ({
  SideToolbarButton: 'SideToolbarButton',
}));
jest.mock('@/svg-icons', () => ({
  ChevronLeft: 'ChevronLeft',
}));
jest.mock('@react-native-community/datetimepicker', () => ({
  __esModule: true,
  default: 'DateTimePicker',
  DateTimePickerAndroid: { open: jest.fn() },
}));
jest.mock('../components/crmIcons', () => ({
  AlertIcon: 'AlertIcon',
  CalendarIcon: 'CalendarIcon',
  ChatIcon: 'ChatIcon',
  CheckIcon: 'CheckIcon',
  ClockIcon: 'ClockIcon',
  LockIcon: 'LockIcon',
}));
jest.mock('../components/crmUi', () => {
  const { Text, View } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    CRM_TONES: { neon: '#70F250', error: '#C9251B' },
    CrmSpinner: () => <View testID="crm-spinner" />,
    CrmMessage: ({ title, action }: { title: string; action?: string }) => (
      <View>
        <Text>{title}</Text>
        {action ? <Text>{action}</Text> : null}
      </View>
    ),
    CrmButton: ({ label, testID }: { label: string; testID?: string }) => (
      <Text testID={testID}>{label}</Text>
    ),
  };
});
jest.mock('../components/OpportunityParts', () => ({
  OpportunityAvatar: 'OpportunityAvatar',
}));
jest.mock('@/hooks', () => ({
  useAppSelector: (selector: (state: unknown) => unknown) => selector({}),
}));
jest.mock('@/store/inbox/inboxSelectors', () => ({
  selectInboxById: () => null,
}));
jest.mock('../crmService', () => ({
  cancelScheduledAction: jest.fn(),
  fetchScheduleMessage: jest.fn(),
  runScheduledAction: jest.fn(),
  updateScheduledAction: jest.fn(),
}));

const message = (): ScheduleMessage => ({
  kind: 'message',
  id: 3,
  opportunityId: 9,
  status: 'completed',
  scheduledAt: '2026-12-20T12:00:00.000Z',
  privateNote: 'oi',
  customerMessage: 'kk',
  failureReason: '',
  reopenConversation: true,
  templateParams: {},
  executedAt: '2026-12-20T12:00:00.000Z',
  cancelledAt: '',
  createdByName: 'Marcos',
  conversationDisplayId: 11,
  appointmentId: 0,
  appointmentName: '',
  minutesBefore: 0,
  whatsappCloud: false,
  windowExpiresAt: null,
  inboxId: 2,
  opportunity: {
    id: 9,
    title: 'Comprar chuchu',
    contactName: 'Felipe Sakaguti',
    createdAt: '',
    inboxId: 2,
    inboxName: 'BR Contato',
    boardId: 4,
    boardName: 'Testes',
    stageId: 5,
    stageName: 'New',
    assigneeId: 1,
    assigneeName: 'Felipe',
    labels: [],
  },
});

const navigation = {
  goBack: jest.fn(),
  navigate: jest.fn(),
  dispatch: jest.fn(),
  replace: jest.fn(),
};

describe('ScheduleMessageScreen', () => {
  beforeEach(() => {
    paletteState.isDark = false;
    rememberSchedules([message()]);
  });

  it('shows a completed message as read-only in light mode', async () => {
    let renderer: TestRenderer.ReactTestRenderer | undefined;
    await act(async () => {
      renderer = TestRenderer.create(
        <ScheduleMessageScreen
          navigation={navigation as never}
          route={
            {
              key: 'ScheduleMessage',
              name: 'ScheduleMessage',
              params: { opportunityId: 9, actionId: 3 },
            } as never
          }
        />,
      );
    });
    expect(renderer?.root.findByProps({ testID: 'crm-schedule-message' })).toBeTruthy();
    expect(
      renderer?.root.findAll(node => node.props.children === 'CRM.SCHEDULES_READ_ONLY').length,
    ).toBeGreaterThan(0);
    expect(renderer?.root.findAllByProps({ testID: 'crm-schedule-save' })).toHaveLength(0);
  });

  it('shows a completed message as read-only in dark mode', async () => {
    paletteState.isDark = true;
    let renderer: TestRenderer.ReactTestRenderer | undefined;
    await act(async () => {
      renderer = TestRenderer.create(
        <ScheduleMessageScreen
          navigation={navigation as never}
          route={
            {
              key: 'ScheduleMessage',
              name: 'ScheduleMessage',
              params: { opportunityId: 9, actionId: 3 },
            } as never
          }
        />,
      );
    });
    expect(renderer?.root.findByProps({ testID: 'crm-schedule-message' }).props.style).toEqual(
      expect.arrayContaining([expect.objectContaining({ backgroundColor: '#111113' })]),
    );
  });

  it('loads the message from the network when the cache is empty', async () => {
    rememberSchedules([]);
    (fetchScheduleMessage as jest.Mock).mockResolvedValueOnce(message());
    let renderer: TestRenderer.ReactTestRenderer | undefined;
    await act(async () => {
      renderer = TestRenderer.create(
        <ScheduleMessageScreen
          navigation={navigation as never}
          route={
            {
              key: 'ScheduleMessage',
              name: 'ScheduleMessage',
              params: { opportunityId: 9, actionId: 3 },
            } as never
          }
        />,
      );
    });
    expect(fetchScheduleMessage).toHaveBeenCalledWith(9, 3);
    expect(renderer?.root.findByProps({ testID: 'crm-schedule-message' })).toBeTruthy();
  });

  it('shows an error when the message cannot be loaded', async () => {
    rememberSchedules([]);
    (fetchScheduleMessage as jest.Mock).mockRejectedValueOnce(
      new Error('CRM.SCHEDULES_LOAD_ERROR'),
    );
    let renderer: TestRenderer.ReactTestRenderer | undefined;
    await act(async () => {
      renderer = TestRenderer.create(
        <ScheduleMessageScreen
          navigation={navigation as never}
          route={
            {
              key: 'ScheduleMessage',
              name: 'ScheduleMessage',
              params: { opportunityId: 9, actionId: 99 },
            } as never
          }
        />,
      );
    });
    expect(
      renderer?.root.findAll(node => node.props.children === 'CRM.SCHEDULES_LOAD_ERROR').length,
    ).toBeGreaterThan(0);
  });
});
