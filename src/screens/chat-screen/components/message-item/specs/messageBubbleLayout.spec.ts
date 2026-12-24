import { processColor } from 'react-native';

import { MESSAGE_TYPES, ORIENTATION, SENDER_TYPES } from '@/constants';
import {
  HIDDEN_META_SPACER_COLOR,
  inlineMessageMetaSpacers,
  lastTextGroupKey,
  messageMetaLayout,
  messageMetaSpacer,
  resolveMessageMetaLayout,
  messageSideChanged,
  sentBySamePerson,
  resolveMessageOrientation,
  showsSenderFooter,
} from '../messageBubbleLayout';

describe('messageMetaLayout', () => {
  it('keeps the time on the last line of a text message', () => {
    expect(messageMetaLayout({ content: 'Oi' })).toBe('inline');
    expect(
      messageMetaLayout({
        content: 'Nao',
        contentAttributes: { inReplyTo: 12 },
      }),
    ).toBe('inline');
  });

  it('puts the time on top of an image that has no caption', () => {
    expect(
      messageMetaLayout({
        content: '   ',
        attachments: [{ fileType: 'image' }],
      }),
    ).toBe('overlay');
    expect(messageMetaLayout({ attachments: [{ fileType: 'video' }] })).toBe('overlay');
  });

  it('keeps the time inside a contact card and ignores the duplicated name', () => {
    expect(messageMetaLayout({ attachments: [{ fileType: 'contact' }] })).toBe('embedded');
    expect(
      messageMetaLayout({
        content: 'Padre Valdeilson',
        attachments: [{ fileType: 'contact' }],
      }),
    ).toBe('embedded');
    expect(
      resolveMessageMetaLayout(
        { content: 'Padre Valdeilson', attachments: [{ fileType: 'contact' }] },
        { email: false, showSenderName: true },
      ),
    ).toBe('embedded');
  });

  it('keeps a separate row when the bubble is not a plain text or image', () => {
    expect(
      messageMetaLayout({
        content: 'Escolha a escolha',
        attachments: [{ fileType: 'image' }],
      }),
    ).toBe('row');
    expect(messageMetaLayout({ attachments: [{ fileType: 'audio' }] })).toBe('row');
    expect(messageMetaLayout({ attachments: [{ fileType: 'file' }] })).toBe('row');
    expect(messageMetaLayout({ contentType: 'voice_call', content: 'call' })).toBe('row');
    expect(messageMetaLayout({ contentType: 'incoming_email', content: 'hello' })).toBe('row');
    expect(
      messageMetaLayout({
        content: 'x',
        contentAttributes: { isUnsupported: true },
      }),
    ).toBe('row');
    expect(messageMetaLayout({ content: '' })).toBe('row');
    expect(
      messageMetaLayout({
        private: true,
        attachments: [{ fileType: 'image' }],
      }),
    ).toBe('row');
    expect(
      messageMetaLayout({
        attachments: [{ fileType: 'image' }],
        contentAttributes: { inReplyTo: 4 },
      }),
    ).toBe('row');
  });
});

describe('resolveMessageMetaLayout', () => {
  it('keeps image time on the photo even inside an email thread', () => {
    expect(
      resolveMessageMetaLayout(
        { attachments: [{ fileType: 'image' }] },
        { email: true, showSenderName: true },
      ),
    ).toBe('overlay');
  });

  it('drops back to the row when the sender name or the email body shares that line', () => {
    expect(
      resolveMessageMetaLayout({ content: 'Oi' }, { email: true, showSenderName: false }),
    ).toBe('row');
    expect(
      resolveMessageMetaLayout({ content: 'Oi' }, { email: false, showSenderName: true }),
    ).toBe('row');
    expect(
      resolveMessageMetaLayout({ content: 'Oi' }, { email: false, showSenderName: false }),
    ).toBe('inline');
  });
});

describe('showsSenderFooter', () => {
  it('keeps the time beside the sender when the avatar is on screen', () => {
    expect(
      showsSenderFooter({
        senderName: 'Elton',
        isOwnMessage: false,
        showAvatar: true,
        email: false,
        layout: 'inline',
      }),
    ).toBe(true);
  });

  it('leaves the time on the text when there is no sender row to hold it', () => {
    expect(
      showsSenderFooter({
        senderName: 'Elton',
        isOwnMessage: true,
        showAvatar: true,
        email: false,
        layout: 'inline',
      }),
    ).toBe(false);
    expect(
      showsSenderFooter({
        senderName: '',
        isOwnMessage: false,
        showAvatar: true,
        email: false,
        layout: 'inline',
      }),
    ).toBe(false);
    expect(
      showsSenderFooter({
        senderName: 'Elton',
        isOwnMessage: false,
        showAvatar: false,
        email: false,
        layout: 'inline',
      }),
    ).toBe(false);
    expect(
      showsSenderFooter({
        senderName: 'Elton',
        isOwnMessage: false,
        showAvatar: true,
        email: true,
        layout: 'inline',
      }),
    ).toBe(false);
    expect(
      showsSenderFooter({
        senderName: 'Elton',
        isOwnMessage: false,
        showAvatar: true,
        email: false,
        layout: 'overlay',
      }),
    ).toBe(false);
    expect(
      showsSenderFooter({
        senderName: 'Elton',
        isOwnMessage: false,
        showAvatar: true,
        email: false,
        layout: 'embedded',
      }),
    ).toBe(false);
  });
});

describe('messageMetaSpacer', () => {
  it('reserves the time and the status icon on outgoing text', () => {
    expect(messageMetaSpacer('08:53 AM', true)).toBe(
      '\u00A0\u00A008:53 AM\u00A0\u00A0\u00A0\u00A0',
    );
  });

  it('reserves only the time when there is no status icon', () => {
    expect(messageMetaSpacer('08:53 AM', false)).toBe('\u00A0\u00A008:53 AM\u00A0\u00A0');
    expect(messageMetaSpacer('', true)).toBe('');
  });

  it('leaves a wider gap before the time when the message stays on one line', () => {
    expect(messageMetaSpacer('08:53 AM', true, true)).toBe(
      '\u00A0\u00A0\u00A0\u00A008:53 AM\u00A0\u00A0\u00A0\u00A0',
    );
    expect(messageMetaSpacer('08:53 AM', false, true)).toBe(
      '\u00A0\u00A0\u00A0\u00A008:53 AM\u00A0\u00A0',
    );
  });
});

describe('inlineMessageMetaSpacers', () => {
  it('offers the wider gap only when the text has no line break', () => {
    expect(inlineMessageMetaSpacers('Oi', '08:53 AM', false).metaSpacerSingleLine).toBe(
      messageMetaSpacer('08:53 AM', false, true),
    );
    expect(
      inlineMessageMetaSpacers('Oi\nTudo bem?', '08:53 AM', false).metaSpacerSingleLine,
    ).toBeUndefined();
  });
});

describe('lastTextGroupKey', () => {
  it('returns the last text group so the spacer sits on the last line only', () => {
    expect(
      lastTextGroupKey({
        key: 'body',
        type: 'body',
        children: [
          {
            key: 'p1',
            type: 'paragraph',
            children: [{ key: 't1', type: 'textgroup' }],
          },
          {
            key: 'p2',
            type: 'paragraph',
            children: [{ key: 't2', type: 'textgroup' }],
          },
        ],
      }),
    ).toBe('t2');
  });

  it('returns null when the tree has no text', () => {
    expect(lastTextGroupKey(undefined)).toBeNull();
    expect(lastTextGroupKey({ key: 'body', type: 'body' })).toBeNull();
  });
});

describe('resolveMessageOrientation', () => {
  it('keeps every sent message on the right, including the bot', () => {
    expect(resolveMessageOrientation({ messageType: MESSAGE_TYPES.OUTGOING })).toBe(
      ORIENTATION.RIGHT,
    );
    expect(
      resolveMessageOrientation({
        messageType: MESSAGE_TYPES.OUTGOING,
        senderType: SENDER_TYPES.AGENT_BOT,
      }),
    ).toBe(ORIENTATION.RIGHT);
    expect(
      resolveMessageOrientation({
        messageType: MESSAGE_TYPES.OUTGOING,
        senderType: 'AgentBot',
      }),
    ).toBe(ORIENTATION.RIGHT);
    expect(resolveMessageOrientation({ messageType: MESSAGE_TYPES.TEMPLATE })).toBe(
      ORIENTATION.RIGHT,
    );
  });

  it('keeps received messages on the left and activity in the center', () => {
    expect(
      resolveMessageOrientation({
        messageType: MESSAGE_TYPES.INCOMING,
        senderType: SENDER_TYPES.CONTACT,
      }),
    ).toBe(ORIENTATION.LEFT);
    expect(resolveMessageOrientation({ messageType: MESSAGE_TYPES.ACTIVITY })).toBe(
      ORIENTATION.CENTER,
    );
  });
});

describe('messageSideChanged', () => {
  it('opens a larger gap only when a sent message meets a received one', () => {
    const sent = { messageType: MESSAGE_TYPES.OUTGOING, senderType: SENDER_TYPES.AGENT_BOT };
    const received = { messageType: MESSAGE_TYPES.INCOMING, senderType: SENDER_TYPES.CONTACT };

    expect(messageSideChanged(sent, received)).toBe(true);
    expect(messageSideChanged(received, sent)).toBe(true);
    expect(messageSideChanged(received, received)).toBe(false);
    expect(messageSideChanged(sent, sent)).toBe(false);
    expect(
      messageSideChanged(sent, { messageType: MESSAGE_TYPES.ACTIVITY, senderType: null }),
    ).toBe(false);
    expect(messageSideChanged(sent, null)).toBe(false);
  });
});

describe('HIDDEN_META_SPACER_COLOR', () => {
  const ALPHA_SHIFT = 24;

  it('is fully transparent', () => {
    expect(Number(processColor(HIDDEN_META_SPACER_COLOR)) >>> ALPHA_SHIFT).toBe(0);
  });

  it('is not the zero color that nested Android text reads as unset and inherits', () => {
    expect(processColor('transparent')).toBe(0);
    expect(processColor(HIDDEN_META_SPACER_COLOR)).not.toBe(0);
  });
});

describe('sentBySamePerson', () => {
  const agentMessage = { messageType: 1 as const, senderId: 7, senderType: 'User' };

  it('matches consecutive messages from one sender', () => {
    expect(sentBySamePerson(agentMessage, { ...agentMessage, senderType: 'user' })).toBe(true);
  });

  it('separates a bot from an agent with the same id, and unknown senders', () => {
    expect(sentBySamePerson(agentMessage, { ...agentMessage, senderType: 'AgentBot' })).toBe(false);
    expect(sentBySamePerson({ messageType: 1 }, { messageType: 1 })).toBe(false);
  });
});
