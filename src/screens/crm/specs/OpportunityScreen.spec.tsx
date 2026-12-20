import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';

import type { KanbanStage } from '@/screens/chat-screen/side-panels/sidePanelTypes';

import OpportunityScreen from '../OpportunityScreen';
import { fetchInboxBoards, fetchOpportunity } from '../crmService';
import type { CrmOpportunity, KanbanBoard } from '../crmTypes';

jest.mock('react-native-reanimated', () => {
  const { View, Text } = jest.requireActual('react-native');
  return { __esModule: true, default: { View, Text } };
});
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('../opportunityFace', () => ({
  shortStamp: (value: string | null) => value ?? '',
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
    canvas: '#FFFFFF',
    ink: '#0C0C0C',
    isDark: false,
  }),
}));
jest.mock('@/i18n', () => ({
  t: (key: string) => key,
  locale: 'pt_BR',
}));
jest.mock('@/hooks', () => ({
  useAppSelector: (selector: (state: unknown) => unknown) => selector({}),
}));
jest.mock('@/store/auth/authSelectors', () => ({
  selectCurrentUserAccount: () => ({ role: 'administrator' }),
  selectUser: () => ({ type: 'User' }),
}));
jest.mock('@/store/inbox/inboxSelectors', () => ({
  selectInboxById: () => null,
}));
jest.mock('@/utils', () => ({
  useHaptic: () => jest.fn(),
  useTabBarHeight: () => 0,
}));
jest.mock('@/utils/toastUtils', () => ({ showToast: jest.fn() }));
jest.mock('@/navigation/split/PageHeader', () => ({
  PageHeader: ({ right }: { right?: React.ReactNode }) => right ?? null,
}));
jest.mock('@/components-next/side-toolbar', () => ({
  HEADER_ICON_COLOR: '#171717',
  GlassCircleButton: 'GlassCircleButton',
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
jest.mock('../components/crmIcons', () => ({
  ArchiveIcon: 'ArchiveIcon',
  CalendarIcon: 'CalendarIcon',
  ChatIcon: 'ChatIcon',
  CheckIcon: 'CheckIcon',
  CloseIcon: 'CloseIcon',
  NoteIcon: 'NoteIcon',
  StageIcon: 'StageIcon',
}));
jest.mock('../components/crmUi', () => ({
  CRM_TONES: {
    successTint: '#E8F5E9',
    warningTint: '#FFF3E0',
  },
  CrmButton: 'CrmButton',
  CrmMessage: 'CrmMessage',
  CrmSpinner: 'CrmSpinner',
}));
jest.mock('../components/OpportunityParts', () => ({
  ConversationRow: 'ConversationRow',
  DetailFields: 'DetailFields',
  OpportunityAvatar: 'OpportunityAvatar',
  OutcomeButton: 'OutcomeButton',
  QuickAction: 'QuickAction',
  SectionCard: 'SectionCard',
  StagePill: 'StagePill',
  Timeline: 'Timeline',
}));
jest.mock('../components/OpportunitySheets', () => ({
  ArchiveSheet: 'ArchiveSheet',
  DetailsSheet: 'DetailsSheet',
  LostSheet: 'LostSheet',
  NoteSheet: 'NoteSheet',
  SaleSheet: 'SaleSheet',
  ScheduleSheet: 'ScheduleSheet',
  StageSheet: 'StageSheet',
}));
jest.mock('../crmService', () => ({
  archiveOpportunity: jest.fn(),
  fetchInboxBoards: jest.fn(),
  fetchOpportunity: jest.fn(),
  moveOpportunity: jest.fn(),
  restoreOpportunity: jest.fn(),
  updateOpportunityDetails: jest.fn(),
}));
jest.mock('@/screens/chat-screen/side-panels/sidePanelApi', () => ({
  saveScheduledAction: jest.fn(),
  updateOpportunityTitle: jest.fn(),
}));
jest.mock('@/screens/chat-screen/side-panels/sidePanelLogic', () => ({
  formatStamp: (value: string | null) => value ?? '',
  saleFieldsForStage: () => [],
}));

const stage: KanbanStage = {
  id: 2,
  name: 'New',
  boardId: 3,
  boardName: 'Funil',
  settings: { stageCategory: 'default' },
};

const opportunity = (overrides: Partial<CrmOpportunity> = {}): CrmOpportunity => ({
  id: 8,
  inboxId: 1,
  name: 'Felipe Sakaguti',
  title: 'Comprar chuchu',
  status: 'won',
  value: null,
  currency: 'BRL',
  product: 'Honda biz',
  service: '',
  companyName: '',
  createdAt: '2026-12-01T12:00:00Z',
  archivedAt: null,
  nextScheduledActionAt: null,
  labels: [],
  stage,
  position: 1,
  phone: '',
  email: '',
  assigneeName: '',
  contactDeleted: false,
  reimported: false,
  conversations: [],
  events: [],
  ...overrides,
});

const board: KanbanBoard = {
  id: 3,
  name: 'Funil',
  active: true,
  inboxId: 1,
  columns: [
    {
      id: 2,
      name: 'New',
      color: '#1F93FF',
      position: 1,
      settings: { stageCategory: 'default' },
      sourceSettings: {},
      leadsCount: 1,
    },
  ],
};

const renderScreen = async () => {
  let renderer!: TestRenderer.ReactTestRenderer;
  await act(async () => {
    renderer = TestRenderer.create(
      <OpportunityScreen
        navigation={{ goBack: jest.fn(), dispatch: jest.fn() } as never}
        route={{ params: { opportunityId: 8 } } as never}
      />,
    );
  });
  return renderer;
};

describe('OpportunityScreen archive action', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (fetchInboxBoards as jest.Mock).mockResolvedValue([board]);
  });

  it('shows the archive icon on an open opportunity', async () => {
    (fetchOpportunity as jest.Mock).mockResolvedValue(opportunity());
    const renderer = await renderScreen();
    const button = renderer.root.findByProps({ testID: 'crm-archive' });
    expect(button.props.accessibilityLabel).toBe('CRM.ARCHIVE');
    expect(button.props.icon.type).toBe('ArchiveIcon');
  });

  it('hides the archive action after the opportunity is archived', async () => {
    (fetchOpportunity as jest.Mock).mockResolvedValue(
      opportunity({ archivedAt: '2026-12-20T12:00:00Z' }),
    );
    const renderer = await renderScreen();
    expect(renderer.root.findAllByProps({ testID: 'crm-archive' })).toHaveLength(0);
  });
});
