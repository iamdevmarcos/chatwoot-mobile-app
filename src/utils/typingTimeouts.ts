import type { TypingData } from '@/types';

export const TYPING_TIMEOUT_MS = 30000;

function typistKey({ conversation, user }: TypingData): string {
  return `${conversation.id}:${user.type}:${user.id}`;
}

export function createTypingTimeouts(onExpire: (data: TypingData) => void) {
  const timers = new Map<string, ReturnType<typeof setTimeout>>();

  const clear = (data: TypingData) => {
    const key = typistKey(data);
    clearTimeout(timers.get(key));
    timers.delete(key);
  };

  const start = (data: TypingData) => {
    clear(data);
    timers.set(
      typistKey(data),
      setTimeout(() => onExpire(data), TYPING_TIMEOUT_MS),
    );
  };

  return { start, clear };
}
