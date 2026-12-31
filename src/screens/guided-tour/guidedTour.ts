import {
  CARD_GAP,
  SCREEN_MARGIN,
  SPOTLIGHT_PADDING,
  spotlightRect,
} from '@/screens/settings/notification-tour/notificationTour';
import type { TourRect, TourSize } from '@/screens/settings/notification-tour/notificationTour';

export type GuidedTourChapter = 'conversations' | 'crm' | 'kanban' | 'settings';

export type GuidedTourTarget =
  | 'tab-bar'
  | 'chats-scope'
  | 'chats-new'
  | 'chats-filters'
  | 'chats-search'
  | 'chats-tabs'
  | 'chats-row'
  | 'chats-my-day'
  | 'crm-title'
  | 'crm-kanban-filter'
  | 'crm-scheduled'
  | 'crm-period'
  | 'crm-inbox'
  | 'crm-chart'
  | 'kanban-switch'
  | 'kanban-tools'
  | 'kanban-stages'
  | 'kanban-sort'
  | 'kanban-card'
  | 'kanban-create'
  | 'settings-account'
  | 'settings-service'
  | 'settings-notifications'
  | 'settings-appearance'
  | 'settings-privacy'
  | 'settings-help';

export type GestureDemoKind = 'swipe-right' | 'swipe-left' | 'long-press';

export type GuidedTourStep = {
  id: string;
  chapter: GuidedTourChapter;
  copy: string;
  target?: GuidedTourTarget;
  optional?: boolean;
  topInset?: number;
  demo?: GestureDemoKind;
};

export type GuidedTourAccess = {
  conversations: boolean;
  manager: boolean;
  assigneeTabCount: number;
};

export type GuidedTourInsets = { top: number; bottom: number };

export type MascotPose = 'arms-crossed' | 'running' | 'thumbs-up';

export type MascotPlacement = { centerX: number; feetY: number; height: number };

export type GuidedTourLayout = {
  spotlight: TourRect | null;
  cardTop: number;
  mascot: MascotPlacement | null;
  tail: boolean;
};

export const TOUR_MOVE_MS = 380;
export const MASCOT_MAX_HEIGHT = 190;
export const MASCOT_RATIO = 457 / 660;
export const TAIL_HEIGHT = 10;

const MASCOT_MIN_HEIGHT = 104;
const MIN_CLIPPED_SPOTLIGHT = 140;
const WIDE_TARGET = 0.6;
const WIDE_TARGET_SIDES = [0.3, 0.7];

const SETTINGS_SECTION_INSET = 24;

function conversationSteps(access: GuidedTourAccess): GuidedTourStep[] {
  const chapter = 'conversations';
  return [
    { id: 'chats-scope', chapter, copy: 'CHATS_SCOPE', target: 'chats-scope' },
    { id: 'chats-filters', chapter, copy: 'CHATS_FILTERS', target: 'chats-filters' },
    { id: 'chats-new', chapter, copy: 'CHATS_NEW', target: 'chats-new' },
    { id: 'chats-search', chapter, copy: 'CHATS_SEARCH', target: 'chats-search' },
    {
      id: 'chats-tabs',
      chapter,
      copy: access.assigneeTabCount > 1 ? 'CHATS_TABS' : 'CHATS_TABS_SINGLE',
      target: 'chats-tabs',
    },
    { id: 'chats-row', chapter, copy: 'CHATS_ROW', target: 'chats-row' },
    {
      id: 'chats-swipe-right',
      chapter,
      copy: 'CHATS_SWIPE_RIGHT',
      target: 'chats-row',
      demo: 'swipe-right',
    },
    {
      id: 'chats-swipe-left',
      chapter,
      copy: 'CHATS_SWIPE_LEFT',
      target: 'chats-row',
      demo: 'swipe-left',
    },
    {
      id: 'chats-hold',
      chapter,
      copy: 'CHATS_HOLD',
      target: 'chats-row',
      demo: 'long-press',
    },
    { id: 'chats-open', chapter, copy: 'CHATS_OPEN', target: 'chats-row' },
    {
      id: 'chats-my-day',
      chapter,
      copy: 'CHATS_MY_DAY',
      target: 'chats-my-day',
      optional: true,
    },
  ];
}

function crmSteps(access: GuidedTourAccess): GuidedTourStep[] {
  const chapter = 'crm';
  return [
    {
      id: 'crm-title',
      chapter,
      copy: access.manager ? 'CRM_TITLE_TEAM' : 'CRM_TITLE_MINE',
      target: 'crm-title',
    },
    {
      id: 'crm-kanban-filter',
      chapter,
      copy: 'CRM_KANBAN_FILTER',
      target: 'crm-kanban-filter',
      optional: true,
    },
    { id: 'crm-scheduled', chapter, copy: 'CRM_SCHEDULED', target: 'crm-scheduled' },
    { id: 'crm-period', chapter, copy: 'CRM_PERIOD', target: 'crm-period' },
    {
      id: 'crm-inbox',
      chapter,
      copy: 'CRM_INBOX',
      target: 'crm-inbox',
      optional: true,
    },
    { id: 'crm-chart', chapter, copy: 'CRM_CHART', target: 'crm-chart', optional: true },
  ];
}

function kanbanSteps(access: GuidedTourAccess): GuidedTourStep[] {
  const chapter = 'kanban';
  return [
    {
      id: 'kanban-switch',
      chapter,
      copy: 'KANBAN_SWITCH',
      target: 'kanban-switch',
      optional: true,
    },
    {
      id: 'kanban-tools',
      chapter,
      copy: 'KANBAN_TOOLS',
      target: 'kanban-tools',
      optional: true,
    },
    {
      id: 'kanban-stages',
      chapter,
      copy: access.manager ? 'KANBAN_STAGES_MANAGER' : 'KANBAN_STAGES',
      target: 'kanban-stages',
      optional: true,
    },
    { id: 'kanban-sort', chapter, copy: 'KANBAN_SORT', target: 'kanban-sort', optional: true },
    { id: 'kanban-card', chapter, copy: 'KANBAN_CARD', target: 'kanban-card', optional: true },
    {
      id: 'kanban-create',
      chapter,
      copy: 'KANBAN_CREATE',
      target: 'kanban-create',
      optional: true,
    },
  ];
}

function settingsStep(
  target: GuidedTourTarget,
  copy: string,
  topInset: number = SETTINGS_SECTION_INSET,
): GuidedTourStep {
  return { id: target, chapter: 'settings', copy, target, topInset };
}

export function buildGuidedTourSteps(access: GuidedTourAccess): GuidedTourStep[] {
  const firstChapter = access.conversations ? 'conversations' : 'crm';
  return [
    { id: 'welcome', chapter: firstChapter, copy: 'WELCOME' },
    {
      id: 'tab-bar',
      chapter: firstChapter,
      copy: access.conversations ? 'TAB_BAR' : 'TAB_BAR_CRM',
      target: 'tab-bar',
    },
    ...(access.conversations ? conversationSteps(access) : []),
    ...crmSteps(access),
    ...kanbanSteps(access),
    settingsStep('settings-account', 'SETTINGS_ACCOUNT'),
    settingsStep('settings-service', 'SETTINGS_SERVICE'),
    settingsStep('settings-notifications', 'SETTINGS_NOTIFICATIONS'),
    settingsStep('settings-appearance', 'SETTINGS_APPEARANCE'),
    settingsStep('settings-privacy', 'SETTINGS_PRIVACY'),
    settingsStep('settings-help', 'SETTINGS_HELP'),
  ];
}

export function chapterProgress(
  steps: GuidedTourStep[],
  index: number,
): { current: number; total: number } {
  const { chapter } = steps[index];
  const inChapter = steps.filter(step => step.chapter === chapter && step.target);
  return { current: inChapter.indexOf(steps[index]) + 1, total: inChapter.length };
}

export function mascotPose(steps: GuidedTourStep[], index: number): MascotPose {
  const step = steps[index];
  if (step.demo && step.demo !== 'long-press') return 'running';
  const opensChapter = steps[index - 1]?.chapter !== step.chapter;
  return opensChapter || index === steps.length - 1 ? 'thumbs-up' : 'arms-crossed';
}

function mascotCenter(target: TourRect, containerWidth: number, index: number, height: number) {
  const reach = (height * MASCOT_RATIO) / 2 + SCREEN_MARGIN;
  const wide = target.width > containerWidth * WIDE_TARGET;
  const wanted = wide
    ? containerWidth * WIDE_TARGET_SIDES[index % WIDE_TARGET_SIDES.length]
    : target.x + target.width / 2;
  return Math.min(containerWidth - reach, Math.max(reach, wanted));
}

export function guidedTourLayout(input: {
  target: TourRect | null;
  container: TourSize;
  insets: GuidedTourInsets;
  cardHeight: number;
  index: number;
}): GuidedTourLayout {
  const { target, container, insets, cardHeight, index } = input;
  const floor = container.height - insets.bottom;
  const place = (room: number, feet: (height: number) => number): MascotPlacement | null => {
    const height = Math.min(MASCOT_MAX_HEIGHT, room);
    if (height < MASCOT_MIN_HEIGHT) return null;
    const centerX = target
      ? mascotCenter(target, container.width, index, height)
      : container.width / 2;
    return { centerX, feetY: feet(height), height };
  };

  if (!target) {
    const room = floor - insets.top - cardHeight - 2 * SCREEN_MARGIN;
    const height = Math.max(0, Math.min(MASCOT_MAX_HEIGHT, room));
    const cardTop = Math.max(insets.top, (container.height - cardHeight + height) / 2);
    return { spotlight: null, cardTop, mascot: place(room, () => cardTop), tail: false };
  }

  const spotlight = spotlightRect(target, container, SPOTLIGHT_PADDING);
  const spotlightBottom = spotlight.y + spotlight.height;
  const cardSpace = cardHeight + CARD_GAP + SCREEN_MARGIN;
  const roomBelow = floor - spotlightBottom;
  const roomAbove = spotlight.y - insets.top;

  if (roomBelow >= cardSpace) {
    const cardTop = spotlightBottom + CARD_GAP;
    const head = cardTop + cardHeight + TAIL_HEIGHT;
    const mascot = place(floor - SCREEN_MARGIN - head, height => head + height);
    return { spotlight, cardTop, mascot, tail: mascot !== null };
  }

  if (roomAbove >= cardSpace) {
    const cardTop = spotlight.y - CARD_GAP - cardHeight;
    return { spotlight, cardTop, mascot: place(roomAbove - cardSpace, () => cardTop), tail: false };
  }

  const cardTop = floor - SCREEN_MARGIN - cardHeight;
  const visible = Math.max(0, cardTop - CARD_GAP - spotlight.y);
  const besideMascot = visible - MASCOT_MIN_HEIGHT;
  const mascot =
    besideMascot >= MIN_CLIPPED_SPOTLIGHT ? place(MASCOT_MIN_HEIGHT, () => cardTop) : null;
  const height = Math.min(spotlight.height, mascot ? besideMascot : visible);
  return { spotlight: { ...spotlight, height }, cardTop, mascot, tail: false };
}

export function sameRect(left: TourRect, right: TourRect): boolean {
  return (
    left.x === right.x &&
    left.y === right.y &&
    left.width === right.width &&
    left.height === right.height
  );
}
