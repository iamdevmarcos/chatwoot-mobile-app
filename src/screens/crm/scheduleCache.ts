import type { ScheduleFilters, ScheduleMessage, ScheduleRecord } from './crmTypes';

let records: ScheduleRecord[] = [];
let filters: ScheduleFilters = { inboxes: [], assignees: [], schedulingInboxes: [] };

export const rememberSchedules = (next: ScheduleRecord[], nextFilters?: ScheduleFilters | null) => {
  records = next;
  if (nextFilters) filters = nextFilters;
};

export const cachedScheduleMessage = (actionId: number): ScheduleMessage | null => {
  const direct = records.find(
    (record): record is ScheduleMessage => record.kind === 'message' && record.id === actionId,
  );
  if (direct) return direct;
  for (const record of records) {
    if (record.kind !== 'appointment') continue;
    const reminder = record.reminders.find(item => item.id === actionId);
    if (reminder) return reminder;
  }
  return null;
};

export const cachedScheduleFilters = () => filters;

export const rememberScheduleFilters = (next: ScheduleFilters) => {
  filters = next;
};
