import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';

import { useSplitView, type SplitViewContextValue } from '@/navigation/split/SplitViewContext';
import { resetSentMessage, setMessageContent } from '@/store/conversation/sendMessageSlice';

import { MyDay } from '../MyDay';
import { buildMyDay, EMPTY_MARKS } from '../myDayModel';
import { useMyDay } from '../useMyDay';
import { hoursFromNow, NOW, opportunity } from './fixtures';

const mockDispatch = jest.fn();
const mockNavigate = jest.fn();
const mockState: { messages: Record<string, unknown>[] } = { messages: [] };

jest.mock('react-redux', () => ({ useStore: () => ({ getState: () => mockState }) }));
jest.mock('@/hooks', () => ({
  useAppDispatch: () => mockDispatch,
  useAppSelector: (selector: (state: unknown) => unknown) => selector(mockState),
}));
jest.mock('@react-navigation/native', () => ({
  StackActions: { push: (name: string, params: object) => ({ name, params }) },
  useNavigation: () => ({ dispatch: mockNavigate }),
}));
jest.mock('@/navigation/split/SplitViewContext', () => ({ useSplitView: jest.fn(() => null) }));
jest.mock('@/store/conversation/conversationSelectors', () => ({
  selectConversationById: (state: typeof mockState) => ({ messages: state.messages }),
}));
jest.mock('@/utils', () => ({ useHaptic: () => jest.fn() }));
jest.mock('@/i18n', () => ({ t: (key: string) => key }));
jest.mock('../myDayMock', () => ({ MY_DAY_MOCK_COUNT: 0 }));
jest.mock('../useMyDay', () => ({ useMyDay: jest.fn() }));
jest.mock('../components/MyDayButton', () => ({ MyDayButton: 'MyDayButton' }));
jest.mock('../components/MyDaySheet', () => ({ MyDaySheet: 'MyDaySheet' }));

const complete = jest.fn();
const [waiting, closing] = [
  opportunity(1, { awaitingReplySince: hoursFromNow(-1) }),
  opportunity(2, { whatsappWindowExpiresAt: hoursFromNow(1) }),
].map(
  item =>
    buildMyDay({ opportunities: [item], appointments: [], conversations: [] }, EMPTY_MARKS, NOW)[0],
);

const day = (fields: Partial<ReturnType<typeof useMyDay>> = {}): ReturnType<typeof useMyDay> => ({
  key: 'myDay:1:2',
  items: [closing, waiting],
  now: NOW,
  ready: true,
  failed: false,
  focused: true,
  refresh: jest.fn(),
  complete,
  snooze: jest.fn(),
  ...fields,
});

const element = (hidden = false) => (
  <MyDay hidden={hidden} compact={false} onShownChange={jest.fn()} />
);

const render = (hidden = false) => {
  let tree!: TestRenderer.ReactTestRenderer;
  act(() => {
    tree = TestRenderer.create(element(hidden));
  });
  return tree;
};

const sheet = (tree: TestRenderer.ReactTestRenderer) =>
  tree.root.findByType('MyDaySheet' as unknown as React.ComponentType);

const revisit = (tree: TestRenderer.ReactTestRenderer) => {
  jest.mocked(useMyDay).mockReturnValue(day({ focused: false }));
  act(() => tree.update(element()));
  jest.mocked(useMyDay).mockReturnValue(day());
  act(() => tree.update(element()));
  act(() => jest.runAllTimers());
};

describe('MyDay', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    mockState.messages = [];
    jest.mocked(useMyDay).mockReturnValue(day());
    jest.mocked(useSplitView).mockReturnValue(null);
  });

  afterEach(() => jest.useRealTimers());

  it('opens a waiting customer with an empty reply', () => {
    const tree = render();
    act(() => sheet(tree).props.onAction(waiting));
    expect(mockDispatch).toHaveBeenLastCalledWith(setMessageContent(''));
    expect(mockNavigate).toHaveBeenCalledWith({
      name: 'ChatScreen',
      params: { conversationId: 1 },
    });
  });

  it('fills a suggestion, and clears it when coming back without sending', () => {
    const tree = render();
    act(() => sheet(tree).props.onAction(closing));
    expect(mockDispatch.mock.lastCall?.[0].payload).toContain('MY_DAY.WRITE_TEXT_SUBJECT');

    revisit(tree);

    expect(mockDispatch).toHaveBeenLastCalledWith(resetSentMessage());
    expect(sheet(tree).props.visible).toBe(true);
    expect(complete).not.toHaveBeenCalled();
  });

  it('completes the customer after a reply is sent', () => {
    const tree = render();
    act(() => sheet(tree).props.onAction(waiting));
    mockState.messages = [
      { messageType: 1, private: false, status: 'sent', createdAt: Date.now() / 1000 + 1 },
    ];
    act(() => tree.update(element()));
    expect(complete).toHaveBeenCalledWith(waiting);
  });

  it('does not suggest text when the conversation opens as a private note', () => {
    mockState.messages = [{ messageType: 0, contentType: 'voice_call', createdAt: 1 }];
    const tree = render();
    act(() => sheet(tree).props.onAction(closing));
    expect(mockDispatch).toHaveBeenLastCalledWith(setMessageContent(''));
  });

  it('keeps the draft when the conversation is already open beside the list', () => {
    const openConversation = jest.fn();
    jest.mocked(useSplitView).mockReturnValue({
      selectedConversationId: closing.conversationId,
      openConversation,
    } as Partial<SplitViewContextValue> as SplitViewContextValue);
    const tree = render();
    act(() => sheet(tree).props.onAction(closing));
    expect(mockDispatch).not.toHaveBeenCalled();
    act(() => sheet(tree).props.onAction(waiting));
    expect(openConversation).toHaveBeenCalledWith(waiting.conversationId);
  });

  it('keeps the button when nothing is pending or loading failed, not while searching', () => {
    const button = 'MyDayButton' as unknown as React.ComponentType;
    expect(render().root.findAllByType(button)).toHaveLength(1);
    expect(render(true).root.findAllByType(button)).toHaveLength(0);
    jest.mocked(useMyDay).mockReturnValue(day({ items: [], failed: true }));
    expect(render().root.findAllByType(button)).toHaveLength(1);
    jest.mocked(useMyDay).mockReturnValue(day({ items: [], ready: false }));
    expect(render().root.findAllByType(button)).toHaveLength(0);
  });
});
