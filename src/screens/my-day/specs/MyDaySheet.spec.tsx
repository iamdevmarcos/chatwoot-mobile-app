import React from 'react';
import { Text } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';

import { MyDaySheet } from '../components/MyDaySheet';
import { buildMyDay, EMPTY_MARKS } from '../myDayModel';
import { hoursFromNow, NOW, opportunity } from './fixtures';

const mockPresent = jest.fn();
const mockDismiss = jest.fn();

jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ bottom: 0 }) }));
jest.mock('@/components-next/common/sheet/Sheet', () => {
  const { useImperativeHandle } = jest.requireActual<typeof React>('react');
  return {
    Sheet: ({ children, ref }: { children: React.ReactNode; ref: React.Ref<unknown> }) => {
      useImperativeHandle(ref, () => ({ present: mockPresent, dismiss: mockDismiss }));
      return children;
    },
  };
});
jest.mock('@/i18n', () => ({ t: (key: string) => key }));
jest.mock('@/theme/useTailwind', () => ({ useTailwind: () => ({ style: () => ({}) }) }));
jest.mock('@/screens/chats/chatsPalette', () => ({ useChatsPalette: () => ({}) }));
jest.mock('@/screens/crm/components/crmIcons', () => ({ CheckIcon: 'Icon', CloseIcon: 'Icon' }));
jest.mock('@/screens/crm/components/crmUi', () => ({ CRM_TONES: {}, CrmButton: 'CrmButton' }));
jest.mock('@/screens/crm/components/CrmCircleButton', () => ({ CrmCircleButton: 'Button' }));
jest.mock('@/screens/crm/components/ConversationPeek', () => ({ ConversationPeek: 'Peek' }));
jest.mock('../components/MyDayCard', () => ({ MyDayCard: 'MyDayCard' }));

const items = buildMyDay(
  {
    opportunities: [
      opportunity(1, { awaitingReplySince: hoursFromNow(-3) }),
      opportunity(2, { whatsappWindowExpiresAt: hoursFromNow(1) }),
      opportunity(3, { awaitingReplySince: hoursFromNow(-1) }),
    ],
    appointments: [],
    conversations: [],
  },
  EMPTY_MARKS,
  NOW,
);

const element = (props: Partial<React.ComponentProps<typeof MyDaySheet>> = {}) => (
  <MyDaySheet
    visible={false}
    items={items}
    now={NOW}
    failed={false}
    onClose={jest.fn()}
    onRetry={jest.fn()}
    onAction={jest.fn()}
    onResolve={jest.fn()}
    onSnooze={jest.fn()}
    {...props}
  />
);

const render = (props?: Partial<React.ComponentProps<typeof MyDaySheet>>) => {
  let tree!: TestRenderer.ReactTestRenderer;
  act(() => {
    tree = TestRenderer.create(element(props));
  });
  return tree;
};

describe('MyDaySheet', () => {
  beforeEach(() => jest.clearAllMocks());

  it('groups the customers by reason, the closing window first', () => {
    const text = render()
      .root.findAllByType(Text)
      .map(node => node.props.children)
      .join('|');
    expect(text).toContain('MY_DAY.GROUP_WINDOW · 1');
    expect(text).toContain('MY_DAY.GROUP_WAITING · 2');
    expect(text.indexOf('GROUP_WINDOW')).toBeLessThan(text.indexOf('GROUP_WAITING'));
  });

  it('opens and closes together with the visible prop', () => {
    const tree = render();
    expect(mockDismiss).not.toHaveBeenCalled();
    act(() => tree.update(element({ visible: true })));
    expect(mockPresent).toHaveBeenCalledTimes(1);
    act(() => tree.update(element()));
    expect(mockDismiss).toHaveBeenCalledTimes(1);
  });

  it('peeks at a conversation, and opens it from there', () => {
    const onAction = jest.fn();
    const { root } = render({ onAction });
    const peek = () => root.findByType('Peek' as unknown as React.ComponentType);
    expect(peek().props.visible).toBe(false);
    act(() => root.findAllByType('MyDayCard' as unknown as React.ComponentType)[0].props.onPeek());
    expect(peek().props).toMatchObject({ visible: true, conversationId: 2 });
    act(() => peek().props.onOpen());
    expect(peek().props.visible).toBe(false);
    expect(onAction).toHaveBeenCalledWith(items[0]);
  });

  it('celebrates an empty day, but not when the refresh failed', () => {
    const done = render({ items: [] }).root;
    expect(done.findAllByProps({ testID: 'my-day-empty' }).length).toBeGreaterThan(0);
    const failed = render({ items: [], failed: true }).root;
    expect(failed.findAllByProps({ testID: 'my-day-empty' })).toHaveLength(0);
    expect(failed.findAllByProps({ testID: 'my-day-failed' }).length).toBeGreaterThan(0);
    const onRetry = jest.fn();
    render({ items: [], failed: true, onRetry })
      .root.findByProps({ testID: 'my-day-retry' })
      .props.onPress();
    expect(onRetry).toHaveBeenCalled();
  });
});
