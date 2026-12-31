import type { TypingData } from '@/types';

import { createTypingTimeouts, TYPING_TIMEOUT_MS } from '../typingTimeouts';

const typing = (id: number, type: 'user' | 'contact') =>
  ({ conversation: { id: 1 }, user: { id, type } }) as TypingData;

describe('createTypingTimeouts', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('expires everyone who is typing in the same conversation', () => {
    const onExpire = jest.fn();
    const timeouts = createTypingTimeouts(onExpire);
    const assistant = typing(7, 'user');
    const contact = typing(7, 'contact');
    timeouts.start(assistant);
    timeouts.start(contact);
    jest.advanceTimersByTime(TYPING_TIMEOUT_MS);
    expect(onExpire.mock.calls).toEqual([[assistant], [contact]]);
  });

  it('keeps the timeout of one typist when another one stops', () => {
    const onExpire = jest.fn();
    const timeouts = createTypingTimeouts(onExpire);
    const assistant = typing(7, 'user');
    const contact = typing(9, 'contact');
    timeouts.start(assistant);
    timeouts.start(contact);
    timeouts.clear(contact);
    jest.advanceTimersByTime(TYPING_TIMEOUT_MS);
    expect(onExpire.mock.calls).toEqual([[assistant]]);
  });
});
