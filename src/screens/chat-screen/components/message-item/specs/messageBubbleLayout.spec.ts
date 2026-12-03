import {
  inlineMessageMetaSpacers,
  lastTextGroupKey,
  messageMetaLayout,
  messageMetaSpacer,
  resolveMessageMetaLayout,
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
