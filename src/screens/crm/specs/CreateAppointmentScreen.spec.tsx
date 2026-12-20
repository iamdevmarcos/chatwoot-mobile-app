import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';

import CreateAppointmentScreen from '../CreateAppointmentScreen';
import { rememberSchedules } from '../scheduleCache';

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
jest.mock('@/screens/chat-screen/side-panels/sidePanelApi', () => ({
  searchContacts: jest.fn(),
}));
jest.mock('../components/crmIcons', () => ({
  BellIcon: 'BellIcon',
  CheckIcon: 'CheckIcon',
  ChevronDownIcon: 'ChevronDownIcon',
  ChevronRightIcon: 'ChevronRightIcon',
  CloseIcon: 'CloseIcon',
  SearchIcon: 'SearchIcon',
  TrashIcon: 'TrashIcon',
}));
jest.mock('../components/OpportunityParts', () => ({
  OpportunityAvatar: 'OpportunityAvatar',
}));
jest.mock('../components/crmUi', () => {
  const { Text, View } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    CRM_TONES: { neon: '#70F250', error: '#C9251B' },
    CrmSpinner: () => <View testID="crm-spinner" />,
    CrmMessage: ({ title }: { title: string }) => <Text>{title}</Text>,
    CrmButton: ({ label, testID }: { label: string; testID?: string }) => (
      <Text testID={testID}>{label}</Text>
    ),
  };
});
jest.mock('@/hooks', () => {
  const dispatch = jest.fn();
  return {
    useAppSelector: (selector: (state: unknown) => unknown) => selector({}),
    useAppDispatch: () => dispatch,
  };
});
jest.mock('@/store/auth/authSelectors', () => ({
  selectCurrentUserAccount: () => ({ role: 'administrator' }),
  selectUser: () => ({ type: 'User' }),
}));
jest.mock('@/store/inbox/inboxSelectors', () => ({
  selectInboxById: () => null,
}));
jest.mock('@/store/inbox/inboxActions', () => ({
  inboxActions: { fetchInboxes: jest.fn() },
}));
jest.mock('../crmService', () => ({
  createCalendarAppointment: jest.fn(),
  enableInboxCrm: jest.fn(),
  fetchSchedules: jest.fn(),
  ExistingContactsError: class ExistingContactsError extends Error {},
  OpportunityChoiceError: class OpportunityChoiceError extends Error {},
}));

const navigation = {
  goBack: jest.fn(),
  navigate: jest.fn(),
  replace: jest.fn(),
};

describe('CreateAppointmentScreen', () => {
  beforeEach(() => {
    paletteState.isDark = false;
    rememberSchedules([], {
      inboxes: [],
      assignees: [],
      schedulingInboxes: [{ id: 4, name: 'Loja', kanbanEnabled: true, hasBoard: true }],
    });
  });

  it('renders the create form in light mode', async () => {
    let renderer: TestRenderer.ReactTestRenderer | undefined;
    await act(async () => {
      renderer = TestRenderer.create(
        <CreateAppointmentScreen
          navigation={navigation as never}
          route={{ key: 'CreateAppointment', name: 'CreateAppointment', params: {} } as never}
        />,
      );
    });
    expect(renderer?.root.findByProps({ testID: 'crm-create-appointment' })).toBeTruthy();
    expect(renderer?.root.findByProps({ testID: 'crm-appointment-create-name' })).toBeTruthy();
    expect(renderer?.root.findByProps({ testID: 'crm-contact-search' })).toBeTruthy();
    expect(renderer?.root.findByProps({ testID: 'crm-mode-existing' })).toBeTruthy();
  });

  it('switches to the new contact fields', async () => {
    let renderer: TestRenderer.ReactTestRenderer | undefined;
    await act(async () => {
      renderer = TestRenderer.create(
        <CreateAppointmentScreen
          navigation={navigation as never}
          route={{ key: 'CreateAppointment', name: 'CreateAppointment', params: {} } as never}
        />,
      );
    });
    await act(async () => {
      renderer?.root.findByProps({ testID: 'crm-mode-new' }).props.onPress();
    });
    expect(renderer?.root.findByProps({ testID: 'crm-contact-name' })).toBeTruthy();
    expect(renderer?.root.findByProps({ testID: 'crm-contact-phone' })).toBeTruthy();
  });

  it('renders the create form in dark mode', async () => {
    paletteState.isDark = true;
    let renderer: TestRenderer.ReactTestRenderer | undefined;
    await act(async () => {
      renderer = TestRenderer.create(
        <CreateAppointmentScreen
          navigation={navigation as never}
          route={{ key: 'CreateAppointment', name: 'CreateAppointment', params: {} } as never}
        />,
      );
    });
    expect(renderer?.root.findByProps({ testID: 'crm-create-appointment' }).props.style).toEqual(
      expect.arrayContaining([expect.objectContaining({ backgroundColor: '#111113' })]),
    );
  });

  it('blocks saving when the inbox has no CRM board', async () => {
    rememberSchedules([], {
      inboxes: [],
      assignees: [],
      schedulingInboxes: [{ id: 4, name: 'Loja', kanbanEnabled: false, hasBoard: false }],
    });
    let renderer: TestRenderer.ReactTestRenderer | undefined;
    await act(async () => {
      renderer = TestRenderer.create(
        <CreateAppointmentScreen
          navigation={navigation as never}
          route={{ key: 'CreateAppointment', name: 'CreateAppointment', params: {} } as never}
        />,
      );
    });
    expect(
      renderer?.root.findAll(node => node.props.children === 'CRM.APPOINTMENT_NO_CRM').length,
    ).toBeGreaterThan(0);
    expect(renderer?.root.findByProps({ testID: 'crm-appointment-enable' })).toBeTruthy();
  });
});
