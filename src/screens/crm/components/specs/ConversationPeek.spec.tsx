import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';

import { ConversationPeek } from '../ConversationPeek';
import { fetchConversationPreview } from '../../crmService';

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('@/theme/useTailwind', () => ({
  useTailwind: () => ({
    style: () => ({}),
    isDark: false,
  }),
}));
jest.mock('@/screens/chats/chatsPalette', () => ({
  useChatsPalette: () => ({
    canvas: '#FFFFFF',
    ink: '#0C0C0C',
    muted: '#5C5C5C',
    subtle: '#767676',
    hairline: '#E6E6E6',
    field: '#F2F2F7',
    isDark: false,
  }),
}));
jest.mock('@/i18n', () => ({
  t: (key: string) => key,
}));
jest.mock('@/screens/auth/login-preview/ChatWallpaper', () => ({
  ChatWallpaper: 'ChatWallpaper',
}));
jest.mock('@/screens/chat-screen/side-panels/sidePanelLogic', () => ({
  formatStamp: () => '20/11 · 19:26',
}));
jest.mock('expo-image', () => ({
  Image: 'Image',
}));
jest.mock('@/screens/chat-screen/components/message-components/AudioBubble', () => ({
  AudioBubble: 'AudioBubble',
}));
jest.mock('../../crmService', () => ({
  fetchConversationPreview: jest.fn(),
}));
jest.mock('../crmIcons', () => ({
  CloseIcon: 'CloseIcon',
}));

const imageMessage = {
  id: 8,
  kind: 'incoming' as const,
  text: '',
  attachment: 'image',
  images: ['https://cdn.example/car.jpg'],
  audios: [],
  createdAt: 12,
  private: false,
};

const missingImage = {
  ...imageMessage,
  id: 9,
  images: [],
};

const audioMessage = {
  id: 10,
  kind: 'incoming' as const,
  text: '',
  attachment: 'audio',
  images: [],
  audios: [{ url: 'https://cdn.example/voice.ogg', extension: 'ogg' }],
  createdAt: 16,
  private: false,
};

const missingAudio = {
  ...audioMessage,
  id: 11,
  audios: [],
};

describe('ConversationPeek', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders the real image from a preview message', async () => {
    (fetchConversationPreview as jest.Mock).mockResolvedValue({
      messages: [imageMessage],
      contactName: 'ROBINHO',
      hasMore: false,
    });
    let renderer: TestRenderer.ReactTestRenderer | undefined;
    await act(async () => {
      renderer = TestRenderer.create(
        <ConversationPeek
          conversationId={11}
          name="ROBINHO"
          visible
          onClose={jest.fn()}
          onOpen={jest.fn()}
        />,
      );
    });
    const image = renderer?.root.findByProps({ testID: 'crm-peek-image' });
    expect(image?.props.source).toEqual({ uri: 'https://cdn.example/car.jpg' });
    expect(renderer?.root.findAll(node => node.props.children === 'CRM.PEEK_IMAGE')).toHaveLength(
      0,
    );
  });

  it('falls back to the image label when the preview has no media url', async () => {
    (fetchConversationPreview as jest.Mock).mockResolvedValue({
      messages: [missingImage],
      contactName: 'ROBINHO',
      hasMore: false,
    });
    let renderer: TestRenderer.ReactTestRenderer | undefined;
    await act(async () => {
      renderer = TestRenderer.create(
        <ConversationPeek
          conversationId={11}
          name="ROBINHO"
          visible
          onClose={jest.fn()}
          onOpen={jest.fn()}
        />,
      );
    });
    expect(renderer?.root.findAllByProps({ testID: 'crm-peek-image' })).toHaveLength(0);
    expect(
      renderer?.root.findAll(node => node.props.children === 'CRM.PEEK_IMAGE').length,
    ).toBeGreaterThan(0);
  });

  it('renders the real audio player from a preview message', async () => {
    (fetchConversationPreview as jest.Mock).mockResolvedValue({
      messages: [audioMessage],
      contactName: 'Marquinhos Soares',
      hasMore: false,
    });
    let renderer: TestRenderer.ReactTestRenderer | undefined;
    await act(async () => {
      renderer = TestRenderer.create(
        <ConversationPeek
          conversationId={12}
          name="Marquinhos Soares"
          visible
          onClose={jest.fn()}
          onOpen={jest.fn()}
        />,
      );
    });
    const audio = renderer?.root.findByProps({ testID: 'crm-peek-audio' });
    expect(audio?.findByType('AudioBubble' as never).props.audioSrc).toBe(
      'https://cdn.example/voice.ogg',
    );
    expect(renderer?.root.findAll(node => node.props.children === 'CRM.PEEK_AUDIO')).toHaveLength(
      0,
    );
  });

  it('falls back to the audio label when the preview has no media url', async () => {
    (fetchConversationPreview as jest.Mock).mockResolvedValue({
      messages: [missingAudio],
      contactName: 'Marquinhos Soares',
      hasMore: false,
    });
    let renderer: TestRenderer.ReactTestRenderer | undefined;
    await act(async () => {
      renderer = TestRenderer.create(
        <ConversationPeek
          conversationId={12}
          name="Marquinhos Soares"
          visible
          onClose={jest.fn()}
          onOpen={jest.fn()}
        />,
      );
    });
    expect(renderer?.root.findAllByProps({ testID: 'crm-peek-audio' })).toHaveLength(0);
    expect(
      renderer?.root.findAll(node => node.props.children === 'CRM.PEEK_AUDIO').length,
    ).toBeGreaterThan(0);
  });
});
