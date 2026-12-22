import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';

import { ConversationSidePanels } from '../ConversationSidePanels';

const mockNavigate = jest.fn();
const mockOpenContact = jest.fn();
let mockInPane = false;

jest.mock('@react-navigation/native', () => ({
  StackActions: { push: (name: string, params: unknown) => ({ name, params }) },
  useNavigation: () => ({ dispatch: mockNavigate }),
}));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ bottom: 0 }) }));
jest.mock('@/theme/useTailwind', () => ({ useTailwind: () => ({ style: () => ({}) }) }));
jest.mock('@/context', () => ({ useChatWindowContext: () => ({ conversationId: 7 }) }));
jest.mock('@/hooks', () => ({ useAppSelector: () => undefined }));
jest.mock('@/navigation/split/SplitViewContext', () => ({
  useIsInDetailPane: () => mockInPane,
  useSplitView: () => ({ openContact: mockOpenContact }),
}));
jest.mock('@/store/inbox/inboxSelectors', () => ({}));
jest.mock('@/store/conversation/conversationSelectors', () => ({}));
jest.mock('../../useFloatingHeaderInset', () => ({
  CHAT_HEADER_HEIGHT: 0,
  useFloatingHeaderInset: () => 0,
}));
jest.mock('../PanelChrome', () => ({ SideRail: 'SideRail' }));
jest.mock('../CommercialActionsPanel', () => ({ CommercialActionsPanel: 'Commercial' }));
jest.mock('../SalesMethodPanel', () => ({ SalesMethodPanel: 'SalesMethod' }));
jest.mock('../ScriptsPanel', () => ({ ScriptsPanel: 'Scripts' }));

const mount = () => {
  let tree!: TestRenderer.ReactTestRenderer;
  act(() => {
    tree = TestRenderer.create(<ConversationSidePanels />);
  });
  return tree.root;
};

describe('ConversationSidePanels', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockInPane = false;
  });

  it('opens the contact page from the rail', () => {
    const root = mount();
    act(() => root.findByType('SideRail' as never).props.onSelect('contact'));
    expect(mockNavigate).toHaveBeenCalledWith({
      name: 'ContactDetails',
      params: { conversationId: 7 },
    });
    expect(root.findAllByType('SideRail' as never)).toHaveLength(1);
  });

  it('opens the contact column on a split layout', () => {
    mockInPane = true;
    const root = mount();
    act(() => root.findByType('SideRail' as never).props.onSelect('contact'));
    expect(mockOpenContact).toHaveBeenCalled();
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it('keeps the other panels over the conversation', () => {
    const root = mount();
    act(() => root.findByType('SideRail' as never).props.onSelect('scripts'));
    expect(root.findAllByType('Scripts' as never)).toHaveLength(1);
    expect(mockNavigate).not.toHaveBeenCalled();
  });
});
