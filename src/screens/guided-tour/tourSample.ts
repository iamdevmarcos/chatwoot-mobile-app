import i18n from '@/i18n';
import type { ChatsListRowData, ChatsListRowInbox } from '@/screens/chats/chatsRowTypes';
import { dashboardQuery } from '@/screens/crm/crmModel';
import type {
  CrmDashboard,
  CrmOpportunity,
  DailyOpportunity,
  KanbanBoard,
  OpportunityPage,
  ScheduledActionItem,
  ScheduledActionsPage,
} from '@/screens/crm/crmTypes';
import type { Label } from '@/types';

export const TOUR_INBOX_ID = -1;
export const TOUR_PERIOD = 'last_30';
export const TOUR_COUNTS = { all: 12, mine: 5, unassigned: 3 };
export const TOUR_MY_DAY_COUNT = 4;

const BOARD_ID = -1;
const DAY_MS = 86_400_000;
const MINUTE_MS = 60_000;
const DAILY_COUNTS = [1, 0, 1, 0, 0, 1, 0, 1, 0, 0, 2, 0, 1, 0, 0];
const PEOPLE = ['Ana Souza', 'Bruno Lima', 'Carla Nunes', 'Diego Martins', 'Júlia Rocha'];
const TEAM = ['Marina Alves', 'Rafael Costa'];

const STAGES = [
  { id: -11, key: 'STAGE_NEW', color: '#E5484D', count: 3 },
  { id: -12, key: 'STAGE_SERVICE', color: '#F5A524', count: 5 },
  { id: -13, key: 'STAGE_PROPOSAL', color: '#228BE6', count: 4 },
  { id: -14, key: 'STAGE_SOLD', color: '#2FB344', count: 2 },
];

const LABELS = [
  { id: -21, key: 'LABEL_CUSTOMER', color: '#2FB344' },
  { id: -22, key: 'LABEL_URGENT', color: '#F5A524' },
];

const sampleText = (key: string) => i18n.t(`GUIDED_TOUR.SAMPLE.${key}`);

const minutesFrom = (now: Date, minutes: number) =>
  new Date(now.getTime() + minutes * MINUTE_MS).toISOString();

export const isTourInbox = (inboxId: number) => inboxId === TOUR_INBOX_ID;

export function sampleLabels(): Label[] {
  return LABELS.map(({ id, key, color }) => ({
    id,
    title: sampleText(key),
    description: '',
    color,
    showOnSidebar: true,
  }));
}

export function sampleConversations(manager: boolean): ChatsListRowData[] {
  const whatsapp: ChatsListRowInbox = {
    name: 'WhatsApp',
    channelType: 'Channel::Whatsapp',
    medium: '',
  };
  const instagram: ChatsListRowInbox = {
    name: 'Instagram',
    channelType: 'Channel::Instagram',
    medium: '',
  };
  const base = {
    isNew: false,
    unread: false,
    unreadCount: 0,
    resolved: false,
    previewKind: 'text' as const,
    senderThumbnail: null,
    hmacVerified: false,
    lastMessage: null,
    labels: [] as string[],
    priority: null,
    inbox: whatsapp,
  };
  const rows = [
    {
      timeLabel: '5m',
      unread: true,
      unreadCount: 2,
      labels: [sampleText('LABEL_CUSTOMER')],
      avatarColor: '#6D37FF',
    },
    { timeLabel: '18m', inbox: instagram, avatarColor: '#0E5A52' },
    { timeLabel: '1h', resolved: true, avatarColor: '#228BE6' },
    { timeLabel: '3h', labels: [sampleText('LABEL_URGENT')], avatarColor: '#E5484D' },
    { timeLabel: '1d', inbox: instagram, resolved: true, avatarColor: '#FF7A00' },
  ];
  return rows.map((row, index) => ({
    ...base,
    ...row,
    id: `tour-${index}`,
    title: PEOPLE[index],
    initials: initials(PEOPLE[index]),
    preview: sampleText(`MESSAGE_${index + 1}`),
    hasStatusRing: row.unread ?? false,
    assigneeName: manager ? TEAM[index % TEAM.length] : null,
  }));
}

function initials(name: string): string {
  return name
    .split(' ')
    .map(part => part.charAt(0))
    .join('');
}

function dailyOpportunities(from: string, to: string): DailyOpportunity[] {
  const start = Date.parse(from);
  const days = Math.round((Date.parse(to) - start) / DAY_MS) + 1;
  return Array.from({ length: days }, (_, index) => ({
    date: new Date(start + index * DAY_MS).toISOString().slice(0, from.length),
    count: DAILY_COUNTS[index % DAILY_COUNTS.length],
    stageCounts: {},
  }));
}

export function sampleDashboard(now: Date): CrmDashboard {
  const { from, to } = dashboardQuery(TOUR_PERIOD, now);
  return {
    period: { start: from, end: to },
    inboxes: [
      {
        id: TOUR_INBOX_ID,
        name: sampleText('BOARD'),
        provider: '',
        total: STAGES.reduce((total, stage) => total + stage.count, 0),
        kanbanEnabled: true,
        boards: [],
        stages: STAGES.map(({ id, key, color, count }) => ({
          id,
          name: sampleText(key),
          color,
          count,
        })),
      },
    ],
    newOpportunities: dailyOpportunities(from, to),
  };
}

export function sampleSchedule(now: Date): {
  summary: ScheduledActionsPage['summary'];
  rows: { action: ScheduledActionItem; overdue: boolean }[];
} {
  const action = (index: number, minutes: number): ScheduledActionItem => ({
    id: index,
    opportunityId: index,
    status: 'pending',
    scheduledAt: minutesFrom(now, minutes),
    privateNote: '',
    customerMessage: '',
    failureReason: '',
    contactName: PEOPLE[index],
    title: sampleText(`DEAL_${index}`),
    stageName: sampleText('STAGE_PROPOSAL'),
    inboxName: '',
  });
  return {
    summary: { total: 2, pending: 1, overdue: 1, failed: 0 },
    rows: [
      { action: action(1, -40), overdue: true },
      { action: action(2, 90), overdue: false },
    ],
  };
}

export function sampleBoard(): KanbanBoard {
  return {
    id: BOARD_ID,
    name: sampleText('BOARD'),
    active: true,
    inboxId: TOUR_INBOX_ID,
    columns: STAGES.map(({ id, key, color, count }, position) => ({
      id,
      name: sampleText(key),
      color,
      position,
      settings: { stageCategory: 'default' },
      sourceSettings: {},
      leadsCount: count,
    })),
  };
}

function sampleOpportunity(index: number, manager: boolean, now: Date): CrmOpportunity {
  const board = sampleBoard();
  const [stage] = board.columns;
  const waiting = index === 0;
  return {
    id: index + 1,
    inboxId: TOUR_INBOX_ID,
    name: PEOPLE[index],
    title: sampleText(`DEAL_${index + 1}`),
    status: 'open',
    value: [1200, 450, 3800][index],
    currency: 'BRL',
    product: '',
    service: '',
    companyName: '',
    createdAt: minutesFrom(now, -60 * (index + 1)),
    archivedAt: null,
    nextScheduledActionAt: null,
    labels: [],
    stage: { ...stage, boardId: board.id, boardName: board.name },
    position: index,
    phone: '',
    email: '',
    assigneeName: manager ? TEAM[index % TEAM.length] : '',
    contactDeleted: false,
    reimported: false,
    conversations: [
      {
        id: index + 1,
        displayId: index + 1,
        status: 'open',
        primary: true,
        inboxId: TOUR_INBOX_ID,
        inboxName: '',
        awaitingReplySince: waiting ? minutesFrom(now, -12) : null,
        assigneeName: '',
        teamName: '',
        botName: '',
        whatsappCloud: false,
        windowExpiresAt: null,
      },
    ],
    events: [],
  };
}

export function sampleColumnPage(manager: boolean, now: Date): OpportunityPage {
  const [{ count }] = STAGES;
  return {
    opportunities: Array.from({ length: count }, (_, index) =>
      sampleOpportunity(index, manager, now),
    ),
    page: 1,
    totalPages: 1,
    count,
  };
}
