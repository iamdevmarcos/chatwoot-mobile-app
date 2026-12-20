type ConversationListener = (conversationId: number | null) => void;

export type KanbanRealtimeEvent = {
  name: string;
  data: Record<string, unknown>;
};

type KanbanRealtimeListener = (event: KanbanRealtimeEvent) => void;

const salesMethodListeners = new Set<ConversationListener>();
const commercialListeners = new Set<ConversationListener>();
const kanbanListeners = new Set<KanbanRealtimeListener>();

const subscribe = (listeners: Set<ConversationListener>, listener: ConversationListener) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const emit = (listeners: Set<ConversationListener>, conversationId: number | null) => {
  listeners.forEach(listener => listener(conversationId));
};

export const subscribeSalesMethodUpdated = (listener: ConversationListener) =>
  subscribe(salesMethodListeners, listener);

export const emitSalesMethodUpdated = (conversationId: number | null) =>
  emit(salesMethodListeners, conversationId);

export const subscribeCommercialUpdated = (listener: ConversationListener) =>
  subscribe(commercialListeners, listener);

export const emitCommercialUpdated = (conversationId: number | null) =>
  emit(commercialListeners, conversationId);

const record = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};

export const subscribeKanbanRealtime = (listener: KanbanRealtimeListener) => {
  kanbanListeners.add(listener);
  return () => {
    kanbanListeners.delete(listener);
  };
};

export const emitKanbanRealtime = (name: string, data: unknown) => {
  const event = { name, data: record(data) };
  kanbanListeners.forEach(listener => listener(event));
};
