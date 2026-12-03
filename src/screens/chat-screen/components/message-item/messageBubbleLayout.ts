export type MessageMetaLayout = 'inline' | 'overlay' | 'embedded' | 'row';

type MetaAttachment = {
  fileType?: string | null;
};

type MetaMessage = {
  content?: string | null;
  contentType?: string | null;
  private?: boolean;
  attachments?: MetaAttachment[] | null;
  contentAttributes?: {
    inReplyTo?: number | null;
    isUnsupported?: boolean;
  } | null;
};

const VISUAL_FILE_TYPES = new Set(['image', 'video', 'ig_reel']);

const blocksInlineMeta = (fileType?: string | null) =>
  fileType === 'audio' || fileType === 'file' || fileType === 'location' || fileType === 'contact';

export const isContactOnlyMessage = (item: MetaMessage) => {
  const attachments = item.attachments ?? [];
  return (
    attachments.length > 0 && attachments.every(attachment => attachment.fileType === 'contact')
  );
};

export const messageMetaLayout = (item: MetaMessage): MessageMetaLayout => {
  if (
    item.contentType === 'incoming_email' ||
    item.contentType === 'voice_call' ||
    item.contentAttributes?.isUnsupported
  ) {
    return 'row';
  }

  const attachments = item.attachments ?? [];
  const visuals = attachments.filter(attachment =>
    VISUAL_FILE_TYPES.has(attachment.fileType ?? ''),
  );
  const hasText = !!item.content?.trim();
  const onlyVisual =
    !item.private &&
    !hasText &&
    !item.contentAttributes?.inReplyTo &&
    visuals.length > 0 &&
    visuals.length === attachments.length;

  if (onlyVisual) {
    return 'overlay';
  }

  if (isContactOnlyMessage(item)) {
    return 'embedded';
  }

  if (hasText && attachments.every(attachment => !blocksInlineMeta(attachment.fileType))) {
    return visuals.length === 0 ? 'inline' : 'row';
  }

  return 'row';
};

export const resolveMessageMetaLayout = (
  item: MetaMessage,
  options: { email: boolean; showSenderName: boolean },
): MessageMetaLayout => {
  const layout = messageMetaLayout(item);
  if (layout === 'overlay' || layout === 'embedded') {
    return layout;
  }
  if (options.email || options.showSenderName) {
    return 'row';
  }
  return layout;
};

const SPACER_GAP = '\u00A0\u00A0';
const SINGLE_LINE_GAP = '\u00A0\u00A0\u00A0\u00A0';
const STATUS_GAP = '\u00A0\u00A0\u00A0\u00A0';

export const messageMetaSpacer = (
  timeLabel: string,
  showStatus: boolean,
  singleLine = false,
): string => {
  if (!timeLabel) {
    return '';
  }
  const leading = singleLine ? SINGLE_LINE_GAP : SPACER_GAP;
  return `${leading}${timeLabel}${showStatus ? STATUS_GAP : SPACER_GAP}`;
};

export const inlineMessageMetaSpacers = (
  content: string,
  timeLabel: string,
  showStatus: boolean,
): { metaSpacer: string; metaSpacerSingleLine?: string } => {
  const metaSpacer = messageMetaSpacer(timeLabel, showStatus);
  if (content.includes('\n') || content.includes('\r')) {
    return { metaSpacer };
  }
  return {
    metaSpacer,
    metaSpacerSingleLine: messageMetaSpacer(timeLabel, showStatus, true),
  };
};

export type MarkdownTreeNode = {
  key: string;
  type: string;
  children?: MarkdownTreeNode[];
};

export const lastTextGroupKey = (node?: MarkdownTreeNode): string | null => {
  let found: string | null = null;
  const walk = (current?: MarkdownTreeNode) => {
    if (!current) {
      return;
    }
    if (current.type === 'textgroup') {
      found = current.key;
    }
    current.children?.forEach(walk);
  };
  walk(node);
  return found;
};
