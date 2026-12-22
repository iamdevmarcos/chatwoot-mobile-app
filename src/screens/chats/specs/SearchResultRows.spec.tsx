import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';

import type { Contact, Conversation, Message } from '@/types';

import { ContactResultRow, ConversationResultRow, MessageResultRow } from '../SearchResultRows';

const mockState = {
  settings: { installationUrl: 'https://app.exemplo.com' },
  contacts: { ids: [1], entities: { 1: { id: 1, thumbnail: '/fotos/ana.jpg' } } },
};

jest.mock('@/hooks', () => ({
  useAppSelector: (selector: (state: unknown) => unknown) => selector(mockState),
}));
jest.mock('expo-image', () => ({ Image: 'Image' }));
jest.mock('@/i18n', () => ({ __esModule: true, default: { t: (key: string) => key } }));
jest.mock('@/theme/useTailwind', () => ({ useTailwind: () => ({ style: () => ({}) }) }));
jest.mock('@/screens/chats/chatsPalette', () => ({ useChatsPalette: () => ({}) }));
jest.mock('@/screens/chats/FilterChannelIcon', () => ({ FilterChannelIcon: 'FilterChannelIcon' }));
jest.mock('@/screens/crm/components/crmIcons', () => ({ ChevronRightIcon: 'ChevronRightIcon' }));
jest.mock('@/screens/crm/components/crmUi', () => ({ CRM_TONES: {} }));
jest.mock('@/screens/crm/components/OpportunityParts', () => ({
  OpportunityAvatar: 'OpportunityAvatar',
}));
jest.mock('@/screens/search/components/shared/HighlightedText', () => ({
  HighlightedText: 'HighlightedText',
}));
jest.mock('@/store/inbox/inboxSelectors', () => ({ selectInboxById: () => undefined }));
jest.mock('@/store/contact/contactSelectors', () => ({
  selectContactById: (state: typeof mockState, id: 1) => state.contacts.entities[id],
}));
jest.mock('@/utils/messageFormatterUtils', () => ({ getPlainText: (text: string) => text }));

const rowProps = { query: 'ana', isFirst: true, onPress: jest.fn() };

const photosOf = (element: React.ReactElement) => {
  let renderer!: TestRenderer.ReactTestRenderer;
  act(() => {
    renderer = TestRenderer.create(element);
  });
  return renderer.root
    .findAllByProps({ testID: 'search-result-photo' })
    .map(photo => photo.props.source.uri);
};

describe('SearchResultRows photo', () => {
  it('shows the photo that came with the result', () => {
    const contact = { id: 2, name: 'Bia', thumbnail: 'https://cdn/bia.jpg' } as Contact;
    expect(photosOf(<ContactResultRow {...rowProps} item={contact} />)).toEqual([
      'https://cdn/bia.jpg',
    ]);
  });

  it('uses the photo already loaded in the app when the result has none', () => {
    const conversation = { id: 9, meta: { sender: { id: 1, name: 'Ana' } } } as Conversation;
    expect(photosOf(<ConversationResultRow {...rowProps} item={conversation} />)).toEqual([
      'https://app.exemplo.com/fotos/ana.jpg',
    ]);
  });

  it('shows the photo of a bot, which comes under another name', () => {
    const message = {
      id: 6,
      content: 'oi',
      sender: { id: 4, name: 'Robô', avatarUrl: 'https://cdn/robo.png' },
    } as Message;
    expect(photosOf(<MessageResultRow {...rowProps} item={message} />)).toEqual([
      'https://cdn/robo.png',
    ]);
  });

  it('does not give an agent the photo of a contact with the same id', () => {
    const message = { id: 5, content: 'oi', sender: { id: 1, name: 'Agente' } } as Message;
    expect(photosOf(<MessageResultRow {...rowProps} item={message} />)).toEqual([]);
  });

  it('keeps only the initials when nobody has a photo', () => {
    const contact = { id: 3, name: 'Caio' } as Contact;
    expect(photosOf(<ContactResultRow {...rowProps} item={contact} />)).toEqual([]);
  });
});
