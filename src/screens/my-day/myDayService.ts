import { isAxiosError } from 'axios';

import { fetchOpportunity, fetchOpportunityPage, fetchSchedules } from '@/screens/crm/crmService';
import type { CrmOpportunity, ScheduleAppointment, ScheduleRecord } from '@/screens/crm/crmTypes';
import { type AccountScopedRequestConfig, apiService } from '@/services/APIService';
import type { ConversationListAPIResponse } from '@/store/conversation/conversationTypes';
import type { Conversation } from '@/types';
import { transformConversation, transformConversationListMeta } from '@/utils/camelCaseKeys';

const QUEUE_LIMIT = 100;
const FORBIDDEN = 403;

export type MyDaySource = {
  opportunities: CrmOpportunity[];
  appointments: ScheduleAppointment[];
  conversations: Conversation[];
  incomplete: boolean;
};

function endOfDay(now: Date) {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
}

function isAppointment(record: ScheduleRecord): record is ScheduleAppointment {
  return record.kind === 'appointment';
}

async function fetchTodayAppointments(userId: number, now: Date) {
  try {
    const page = await fetchSchedules('appointments', {
      start_at: now.toISOString(),
      end_at: endOfDay(now).toISOString(),
      assignee_id: String(userId),
      status: 'pending',
    });
    return page.records.filter(isAppointment);
  } catch {
    return [];
  }
}

async function fetchMissing(ids: number[]) {
  const settled = await Promise.allSettled(ids.map(fetchOpportunity));
  return settled.flatMap(result => (result.status === 'fulfilled' ? [result.value] : []));
}

async function fetchUnattendedPage(page: number) {
  const config: AccountScopedRequestConfig = {
    silent: true,
    params: {
      assignee_type: 'me',
      status: 'open',
      conversation_type: 'unattended',
      sort_by: 'waiting_since_asc',
      page,
    },
  };
  const response = await apiService.get<ConversationListAPIResponse>('conversations', config);
  const { payload, meta } = response.data.data;
  return {
    conversations: payload.map(transformConversation),
    total: transformConversationListMeta(meta).mineCount,
  };
}

async function fetchUnattended() {
  const first = await fetchUnattendedPage(1);
  const size = first.conversations.length;
  if (size === 0) return [];
  const pages = Math.ceil(Math.min(first.total, QUEUE_LIMIT) / size);
  const rest = await Promise.all(
    Array.from({ length: Math.max(0, pages - 1) }, (_, index) => fetchUnattendedPage(index + 2)),
  );
  return [first, ...rest].flatMap(page => page.conversations);
}

function crmUnavailable(error: unknown) {
  const cause = error instanceof Error ? error.cause : null;
  return isAxiosError(cause) && cause.response?.status === FORBIDDEN;
}

async function fetchCrm(userId: number, now: Date) {
  const [page, appointments] = await Promise.all([
    fetchOpportunityPage({
      conversation_assignee_id: userId,
      conversation_status: 'open',
      sort_by: 'awaiting_reply_since',
      per_page: QUEUE_LIMIT,
    }),
    fetchTodayAppointments(userId, now),
  ]);
  const loaded = new Set(page.opportunities.map(opportunity => opportunity.id));
  const missing = [...new Set(appointments.map(item => item.opportunityId))].filter(
    id => !loaded.has(id),
  );
  return {
    opportunities: [...page.opportunities, ...(await fetchMissing(missing))],
    appointments,
  };
}

export async function fetchMyDay(userId: number, now: Date): Promise<MyDaySource> {
  const [crm, conversations] = await Promise.allSettled([fetchCrm(userId, now), fetchUnattended()]);
  if (crm.status === 'rejected' && conversations.status === 'rejected') throw conversations.reason;
  return {
    ...(crm.status === 'fulfilled' ? crm.value : { opportunities: [], appointments: [] }),
    conversations: conversations.status === 'fulfilled' ? conversations.value : [],
    incomplete:
      conversations.status === 'rejected' ||
      (crm.status === 'rejected' && !crmUnavailable(crm.reason)),
  };
}
