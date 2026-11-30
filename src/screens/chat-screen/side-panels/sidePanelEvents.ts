type ConversationListener = (conversationId: number | null) => void;

const salesMethodListeners = new Set<ConversationListener>();
const commercialListeners = new Set<ConversationListener>();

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
