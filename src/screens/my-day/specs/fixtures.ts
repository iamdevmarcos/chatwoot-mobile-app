import type { Conversation } from '@/types';
import { normalizeOpportunity, normalizeScheduleAppointment } from '@/screens/crm/crmModel';

export const NOW = new Date(2026, 11, 22, 10, 0, 0);

const MS_PER_SECOND = 1000;
const MS_PER_HOUR = 3_600_000;

export const hoursFromNow = (hours: number) =>
  new Date(NOW.getTime() + hours * MS_PER_HOUR).toISOString();

export const opportunity = (
  id: number,
  conversation: Record<string, unknown> = {},
  fields: Record<string, unknown> = {},
) =>
  normalizeOpportunity({
    id,
    name: `Cliente ${id}`,
    product: 'Plano anual',
    status: 'open',
    conversations: [
      {
        id: id + 1000,
        displayId: id,
        status: 'open',
        primary: true,
        isWhatsappCloud: true,
        whatsappWindowExpiresAt: hoursFromNow(10),
        ...conversation,
      },
    ],
    ...fields,
  });

export const conversation = (id: number, fields: Partial<Conversation> = {}) =>
  ({
    id,
    inboxId: 5,
    status: 'open',
    waitingSince: Date.parse(hoursFromNow(-1)) / MS_PER_SECOND,
    messages: [{ id, messageType: 0, private: false, content: 'Oi' }],
    lastNonActivityMessage: null,
    meta: { sender: { id: id + 100, name: `Contato ${id}` } },
    ...fields,
  }) as unknown as Conversation;

export const appointment = (id: number, opportunityId: number, startsAt: string) =>
  normalizeScheduleAppointment({
    kind: 'appointment',
    id,
    salesOpportunityId: opportunityId,
    status: 'pending',
    startsAt,
    name: 'Visita',
  });
