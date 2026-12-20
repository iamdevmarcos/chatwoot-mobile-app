import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';

import AppointmentScreen from '../AppointmentScreen';
import { fetchAppointment, fetchOpportunity } from '../crmService';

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
  BellIcon: 'BellIcon',
  CalendarIcon: 'CalendarIcon',
  ChatIcon: 'ChatIcon',
  CheckIcon: 'CheckIcon',
  ChevronDownIcon: 'ChevronDownIcon',
  ChevronRightIcon: 'ChevronRightIcon',
  ClockIcon: 'ClockIcon',
  TrashIcon: 'TrashIcon',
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
  fetchAppointment: jest.fn(),
  fetchOpportunity: jest.fn(),
  updateAppointment: jest.fn(),
  cancelAppointment: jest.fn(),
}));

const appointment = {
  kind: 'appointment' as const,
  id: 8,
  opportunityId: 9,
  status: 'pending',
  scheduledAt: '2026-12-21T12:00:00.000Z',
  startsAt: '2026-12-21T12:00:00.000Z',
  endsAt: '2026-12-21T13:00:00.000Z',
  name: 'Visita',
  description: '',
  cancelledAt: '',
  createdByName: 'Marcos',
  reminders: [],
  opportunity: {
    id: 9,
    title: 'Retorno',
    contactName: 'Ana',
    createdAt: '',
    inboxId: 2,
    inboxName: 'Loja',
    boardId: 4,
    boardName: 'Vendas',
    stageId: 5,
    stageName: 'Novo',
    assigneeId: 1,
    assigneeName: 'Felipe',
    labels: [],
  },
};

const navigation = {
  goBack: jest.fn(),
  navigate: jest.fn(),
};

const renderers: TestRenderer.ReactTestRenderer[] = [];

const renderScreen = async () => {
  let renderer: TestRenderer.ReactTestRenderer | undefined;
  await act(async () => {
    renderer = TestRenderer.create(
      <AppointmentScreen
        navigation={navigation as never}
        route={
          {
            key: 'Appointment',
            name: 'Appointment',
            params: { opportunityId: 9, appointmentId: 8 },
          } as never
        }
      />,
    );
  });
  renderers.push(renderer as TestRenderer.ReactTestRenderer);
  return renderer as TestRenderer.ReactTestRenderer;
};

describe('AppointmentScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    paletteState.isDark = false;
    (fetchAppointment as jest.Mock).mockResolvedValue(appointment);
    (fetchOpportunity as jest.Mock).mockResolvedValue({
      id: 9,
      name: 'Ana',
      inboxId: 2,
      conversations: [],
    });
  });

  afterEach(() => {
    renderers.splice(0).forEach(renderer => {
      act(() => {
        renderer.unmount();
      });
    });
  });

  it('loads the appointment in light mode', async () => {
    const renderer = await renderScreen();
    expect(fetchAppointment).toHaveBeenCalledWith(9, 8);
    expect(renderer.root.findByProps({ testID: 'crm-appointment-screen' })).toBeTruthy();
    expect(renderer.root.findByProps({ testID: 'crm-appointment-name' }).props.value).toBe(
      'Visita',
    );
  });

  it('loads the appointment in dark mode', async () => {
    paletteState.isDark = true;
    const renderer = await renderScreen();
    expect(renderer.root.findByProps({ testID: 'crm-appointment-screen' }).props.style).toEqual(
      expect.arrayContaining([expect.objectContaining({ backgroundColor: '#111113' })]),
    );
  });

  it('shows a retry action when the appointment fails to load', async () => {
    (fetchAppointment as jest.Mock).mockRejectedValueOnce(new Error('offline'));
    const renderer = await renderScreen();
    expect(renderer.root.findAll(node => node.props.children === 'offline').length).toBeGreaterThan(
      0,
    );
  });
});
