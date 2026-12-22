import { normalizeOpportunity, normalizeScheduleAppointment } from '@/screens/crm/crmModel';
import { InboxService } from '@/store/inbox/inboxService';
import type { Conversation } from '@/types';
import type { Inbox } from '@/types/Inbox';
import { transformConversation } from '@/utils/camelCaseKeys';

import type { MyDaySource } from './myDayService';

export const MY_DAY_MOCK_COUNT = __DEV__ ? Number(process.env.EXPO_PUBLIC_MY_DAY_MOCK ?? 0) : 0;

const FIRST_MOCK_ID = 900_000_000;
const MS_PER_SECOND = 1000;
const MS_PER_MINUTE = 60_000;
const WINDOW_EVERY = 6;
const VISIT_EVERY = 9;
const DEAL_EVERY = 2;
const FIRST_WINDOW_MINUTES = 8;
const WINDOW_STEP_MINUTES = 13;
const WINDOW_SPREAD = 8;
const WAIT_STEP_MINUTES = 47;
const VISIT_STEP_MINUTES = 10;
const STARTED_AT = Date.now();

const NAMES = [
  'Helena Prado',
  'Bruno Sales de Albuquerque Neto',
  'Carla Nunes',
  'Diego Martins',
  'Fernanda Lima',
  'Rafael Moura',
  'Juliana Castro',
  'Auto Peças Irmãos Guimarães Ltda',
  'Pedro Antunes',
  'Bia',
  'Larissa Fontes',
];

const PRODUCTS = ['Plano anual', 'Consultoria de implantação', 'Plano mensal', 'Honda CG 160'];

const TEXTS = [
  'Oi, tudo bem?',
  'Perfeito! Me manda a proposta com os três planos? Quero fechar ainda essa semana se der.',
  'Qual o prazo de entrega?',
  'Consegue melhorar esse valor? Achei outro lugar um pouco mais barato, mas prefiro com vocês.',
  'Ok',
  'Bom dia, ainda tem vaga para sábado?',
];

const pick = <T>(values: T[], index: number) => values[index % values.length];

const fromStart = (minutes: number) => new Date(STARTED_AT + minutes * MS_PER_MINUTE).toISOString();

const seconds = (iso: string | null) => (iso ? Date.parse(iso) / MS_PER_SECOND : 0);

function mockCustomer(index: number, inbox: Inbox | undefined) {
  const id = FIRST_MOCK_ID + index;
  const visit = index % VISIT_EVERY === VISIT_EVERY - 1;
  const closing = !visit && index % WINDOW_EVERY === 0;
  const waitingSince = visit ? null : fromStart(-(index + 1) * WAIT_STEP_MINUTES);
  const windowMinutes =
    FIRST_WINDOW_MINUTES + ((index / WINDOW_EVERY) % WINDOW_SPREAD) * WINDOW_STEP_MINUTES;
  const expiresAt = closing ? fromStart(windowMinutes) : null;
  const name = pick(NAMES, index);

  const conversation: Conversation = transformConversation({
    id,
    inboxId: inbox?.id ?? 0,
    status: 'open',
    waitingSince: seconds(waitingSince),
    replyWindowExpiresAt: seconds(expiresAt) || null,
    messages: [
      { id, conversationId: id, messageType: 0, private: false, content: pick(TEXTS, index) },
    ],
    meta: { sender: { id, name } },
  } as unknown as Conversation);

  const opportunity = normalizeOpportunity({
    id,
    name,
    product: pick(PRODUCTS, index),
    status: 'open',
    conversations: [
      {
        id,
        displayId: id,
        status: 'open',
        primary: true,
        inbox: { id: inbox?.id, name: inbox?.name },
        awaitingReplySince: waitingSince,
        isWhatsappCloud: closing,
        whatsappWindowExpiresAt: expiresAt,
      },
    ],
  });

  const appointment = normalizeScheduleAppointment({
    kind: 'appointment',
    id,
    salesOpportunityId: id,
    status: 'pending',
    startsAt: fromStart((index + 1) * VISIT_STEP_MINUTES),
    name: 'Visita',
  });

  return { visit, deal: visit || index % DEAL_EVERY === 0, conversation, opportunity, appointment };
}

export async function fetchMockMyDay(count: number): Promise<MyDaySource> {
  const inboxes = await InboxService.index().then(
    response => response.payload,
    () => [],
  );
  const customers = Array.from({ length: count }, (_, index) =>
    mockCustomer(index, inboxes.length > 0 ? pick(inboxes, index) : undefined),
  );
  return {
    conversations: customers.map(customer => customer.conversation),
    opportunities: customers.filter(item => item.deal).map(customer => customer.opportunity),
    appointments: customers.filter(item => item.visit).map(customer => customer.appointment),
    incomplete: false,
  };
}
