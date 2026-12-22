import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';

import ScheduledActionsScreen from '../ScheduledActionsScreen';
import { fetchAllSchedules, fetchSchedules } from '../crmService';

const paletteState = { isDark: false };

jest.mock('react-native-reanimated', () => {
  const { View, Text } = jest.requireActual('react-native');
  return { __esModule: true, default: { View, Text } };
});
jest.mock('@react-navigation/native', () => ({
  useFocusEffect: (effect: () => void) => {
    const ReactRuntime = jest.requireActual<typeof import('react')>('react');
    ReactRuntime.useEffect(effect, [effect]);
  },
}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('@/theme/useTailwind', () => ({
  useTailwind: () => ({
    style: () => ({}),
    color: () => '#374151',
    isDark: paletteState.isDark,
  }),
}));
jest.mock('@/screens/chats/chatsPalette', () => {
  const palette = () => ({
    canvas: paletteState.isDark ? '#111113' : '#FFFFFF',
    ink: paletteState.isDark ? '#F2F2F2' : '#0C0C0C',
    muted: '#5C5C5C',
    subtle: '#767676',
    hairline: '#E6E6E6',
    field: '#F2F2F7',
    isDark: paletteState.isDark,
  });
  return { useChatsPalette: palette, useSheetPalette: palette };
});
jest.mock('@/i18n', () => ({
  t: (key: string) => key,
  locale: 'pt_BR',
}));
jest.mock('@/utils', () => ({
  useHaptic: () => jest.fn(),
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
jest.mock('@/components-next/common/sheet/Sheet', () => {
  const ReactRuntime = jest.requireActual<typeof import('react')>('react');
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  const Sheet = ReactRuntime.forwardRef(
    (
      props: { children?: React.ReactNode },
      ref: React.Ref<{ present: () => void; dismiss: () => void; resize: () => void }>,
    ) => {
      ReactRuntime.useImperativeHandle(ref, () => ({
        present: jest.fn(),
        dismiss: jest.fn(),
        resize: jest.fn(),
      }));
      return <View>{props.children}</View>;
    },
  );
  return { Sheet };
});
jest.mock('@react-native-community/datetimepicker', () => ({
  __esModule: true,
  default: 'DateTimePicker',
  DateTimePickerAndroid: { open: jest.fn() },
}));
jest.mock('../components/crmIcons', () => ({
  CalendarIcon: 'CalendarIcon',
  ChevronDownIcon: 'ChevronDownIcon',
  ChevronLeftIcon: 'ChevronLeftIcon',
  ChevronRightIcon: 'ChevronRightIcon',
  ListIcon: 'ListIcon',
  PlusIcon: 'PlusIcon',
  SlidersIcon: 'SlidersIcon',
  SearchIcon: 'SearchIcon',
  CloseIcon: 'CloseIcon',
  AlertIcon: 'AlertIcon',
  ChatIcon: 'ChatIcon',
  CheckIcon: 'CheckIcon',
  ClockIcon: 'ClockIcon',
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
    SheetTitle: ({ title }: { title: string }) => <Text>{title}</Text>,
  };
});
jest.mock('@/svg-icons/common/BadgeCheck', () => ({
  BadgeCheckIcon: 'BadgeCheckIcon',
}));
jest.mock('../components/OpportunityParts', () => ({
  OpportunityAvatar: 'OpportunityAvatar',
}));
jest.mock('../crmService', () => ({
  fetchSchedules: jest.fn(),
  fetchAllSchedules: jest.fn(),
}));

const opportunity = {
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
};

const page = {
  records: [
    {
      kind: 'message' as const,
      id: 3,
      opportunityId: 9,
      status: 'completed',
      scheduledAt: '2026-12-20T12:00:00.000Z',
      privateNote: '',
      customerMessage: 'Comprar chuchu',
      failureReason: '',
      reopenConversation: true,
      templateParams: {},
      executedAt: '',
      cancelledAt: '',
      createdByName: '',
      conversationDisplayId: 0,
      appointmentId: 0,
      appointmentName: '',
      minutesBefore: 0,
      whatsappCloud: false,
      windowExpiresAt: null,
      inboxId: 2,
      opportunity,
    },
  ],
  summary: { total: 2, pending: 1, overdue: 0, failed: 0 },
  nextPage: null,
  filters: { inboxes: [], assignees: [], schedulingInboxes: [] },
};

const navigation = {
  goBack: jest.fn(),
  navigate: jest.fn(),
  dispatch: jest.fn(),
  replace: jest.fn(),
};

const renderers: TestRenderer.ReactTestRenderer[] = [];

const renderScreen = async () => {
  let renderer: TestRenderer.ReactTestRenderer | undefined;
  await act(async () => {
    renderer = TestRenderer.create(
      <ScheduledActionsScreen
        navigation={navigation as never}
        route={{ key: 'ScheduledActions', name: 'ScheduledActions' } as never}
      />,
    );
  });
  renderers.push(renderer as TestRenderer.ReactTestRenderer);
  return renderer as TestRenderer.ReactTestRenderer;
};

describe('ScheduledActionsScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    paletteState.isDark = false;
    (fetchSchedules as jest.Mock).mockResolvedValue(page);
    (fetchAllSchedules as jest.Mock).mockResolvedValue(page);
  });

  afterEach(() => {
    renderers.splice(0).forEach(renderer => {
      act(() => {
        renderer.unmount();
      });
    });
  });

  it('loads the combined list in light mode', async () => {
    const renderer = await renderScreen();
    expect(fetchSchedules).toHaveBeenCalled();
    expect(renderer.root.findByProps({ testID: 'crm-schedules-screen' })).toBeTruthy();
    expect(renderer.root.findByProps({ testID: 'crm-schedule-kind-all' })).toBeTruthy();
    expect(renderer.root.findByProps({ testID: 'crm-schedule-card' })).toBeTruthy();
  });

  it('loads the combined list in dark mode', async () => {
    paletteState.isDark = true;
    const renderer = await renderScreen();
    expect(renderer.root.findByProps({ testID: 'crm-schedules-screen' }).props.style).toEqual(
      expect.arrayContaining([expect.objectContaining({ backgroundColor: '#111113' })]),
    );
  });

  it('switches to the calendar and shows the empty error path', async () => {
    const renderer = await renderScreen();
    await act(async () => {
      renderer.root.findByProps({ testID: 'crm-schedule-view' }).props.onPress();
    });
    expect(fetchAllSchedules).toHaveBeenCalled();
    expect(renderer.root.findByProps({ testID: 'crm-schedule-calendar' })).toBeTruthy();
  });

  it('selects a start and end day on the calendar', async () => {
    const renderer = await renderScreen();
    await act(async () => {
      renderer.root.findByProps({ testID: 'crm-schedule-view' }).props.onPress();
    });
    await act(async () => {
      renderer.root.findByProps({ testID: 'crm-schedule-day-2026-12-04' }).props.onPress();
    });
    expect(
      renderer.root.findByProps({ testID: 'crm-schedule-day-2026-12-04' }).props.accessibilityState,
    ).toEqual({ selected: true });
    expect(
      renderer.root.findByProps({ testID: 'crm-schedule-day-2026-12-20' }).props.accessibilityState,
    ).toEqual({ selected: true });
    expect(
      renderer.root.findByProps({ testID: 'crm-schedule-day-2026-12-06' }).props.accessibilityState,
    ).toEqual({ selected: true });
    await act(async () => {
      renderer.root.findByProps({ testID: 'crm-schedule-day-2026-12-08' }).props.onPress();
    });
    expect(
      renderer.root.findByProps({ testID: 'crm-schedule-day-2026-12-08' }).props.accessibilityState,
    ).toEqual({ selected: true });
    expect(
      renderer.root.findByProps({ testID: 'crm-schedule-day-2026-12-04' }).props.accessibilityState,
    ).toEqual({ selected: false });
  });

  it('shows a retry action when the list fails to load', async () => {
    (fetchSchedules as jest.Mock).mockRejectedValueOnce(new Error('offline'));
    const renderer = await renderScreen();
    expect(renderer.root.findAll(node => node.props.children === 'offline').length).toBeGreaterThan(
      0,
    );
  });
});
