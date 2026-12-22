import type { Conversation } from '@/types';

export type MyDayReason = 'window' | 'waiting' | 'visit';

export type MyDayAction = 'reply' | 'write' | 'confirm';

export type MyDayItem = {
  conversationId: number;
  conversation: Conversation | null;
  inboxId: number;
  inboxName: string;
  name: string;
  subject: string;
  reason: MyDayReason;
  action: MyDayAction;
  at: string;
  canSuggest: boolean;
  signatures: string[];
};

export type MyDayGroup = { reason: MyDayReason; items: MyDayItem[] };

export type MyDayMarks = {
  snoozed: Record<string, number>;
  handled: Record<string, number>;
};

export type SnoozeChoice = 'hour' | 'evening' | 'tomorrow';
