import { isLostStage, isSaleStage } from '@/screens/chat-screen/side-panels/sidePanelLogic';

import type { KanbanBoard, KanbanColumn } from './crmTypes';

export type Outcome = 'won' | 'lost';

export const SCHEDULE_PRESET_DAYS = [1, 3, 7, 15, 30] as const;

const SCHEDULE_HOUR = 9;

export function presetScheduleDate(now: Date, days: number) {
  const date = new Date(now);
  date.setDate(date.getDate() + days);
  date.setHours(SCHEDULE_HOUR, 0, 0, 0);
  return date;
}

export function samePresetDay(date: Date, now: Date, days: number) {
  return date.getTime() === presetScheduleDate(now, days).getTime();
}

export function outcomeColumns(board: Pick<KanbanBoard, 'columns'> | null, outcome: Outcome) {
  const matches = outcome === 'won' ? isSaleStage : isLostStage;
  return (board?.columns ?? []).filter((column: KanbanColumn) => matches(column));
}

export function detailsChanged(
  saved: { title: string; product: string; service: string; value: number | null },
  draft: { title: string; product: string; service: string; value: number | null },
) {
  return (
    saved.title !== draft.title.trim() ||
    saved.product !== draft.product.trim() ||
    saved.service !== draft.service.trim() ||
    saved.value !== draft.value
  );
}
