import type { ContactRecord } from '@/screens/chat-screen/side-panels/sidePanelTypes';
import type { Contact, Conversation, ConversationStatus, CustomAttribute } from '@/types';
import { formatAttributeValue } from '@/utils/attributeUtils';
import { toCustomAttributeKey } from '@/utils/camelCaseKeys';

export type ContactTab = 'service' | 'contact' | 'conversations';

export type StatusPill = {
  status: ConversationStatus;
  selected: boolean;
  labelKey: string;
};

export type AttributeRow = {
  attribute: CustomAttribute;
  value: string;
};

export type SocialLink = {
  key: string;
  label: string;
  url: string;
};

export const CONVERSATIONS_LIMIT = 20;

const MILLISECONDS = 1000;

const STATUS_ORDER: ConversationStatus[] = ['open', 'pending', 'snoozed', 'resolved'];

const SOCIAL_NETWORKS = [
  { key: 'facebook', label: 'Facebook', base: 'https://facebook.com/' },
  { key: 'twitter', label: 'X', base: 'https://x.com/' },
  { key: 'github', label: 'GitHub', base: 'https://github.com/' },
  { key: 'linkedin', label: 'LinkedIn', base: 'https://linkedin.com/in/' },
  { key: 'instagram', label: 'Instagram', base: 'https://instagram.com/' },
  { key: 'telegram', label: 'Telegram', base: 'https://t.me/' },
];

export const contactTabs = (hasConversation: boolean): ContactTab[] =>
  hasConversation ? ['service', 'contact', 'conversations'] : ['contact', 'conversations'];

export const statusPills = (current?: ConversationStatus): StatusPill[] =>
  STATUS_ORDER.map(status => {
    const selected = status === current;
    return {
      status,
      selected,
      labelKey: `CONTACT_PAGE.${selected ? 'STATUS' : 'SET_STATUS'}.${status.toUpperCase()}`,
    };
  });

export const splitConversations = (
  conversations: Conversation[],
  current?: Conversation | null,
): { current: Conversation | null; others: Conversation[] } => ({
  current: current ?? null,
  others: conversations
    .filter(conversation => conversation.id !== current?.id)
    .sort((left, right) => right.lastActivityAt - left.lastActivityAt),
});

export const conversationCountLabel = (count: number): string =>
  count >= CONVERSATIONS_LIMIT ? `${CONVERSATIONS_LIMIT}+` : `${count}`;

export const attributeRows = (
  attributes: CustomAttribute[],
  values: Record<string, unknown> | undefined,
): AttributeRow[] =>
  attributes
    .map(attribute => ({
      attribute,
      value: formatAttributeValue(values?.[toCustomAttributeKey(attribute.attributeKey)]),
    }))
    .sort((left, right) => Number(right.value !== '') - Number(left.value !== ''));

export const contactRecordFrom = (contact?: Contact | null): ContactRecord | null =>
  contact
    ? {
        ...contact,
        customAttributes: contact.customAttributes ?? {},
        additionalAttributes: contact.additionalAttributes ?? {},
      }
    : null;

export const socialLinks = (additional: Contact['additionalAttributes'] | undefined) => {
  const handles: Record<string, string | undefined> = {
    twitter: additional?.twitterScreenName,
    telegram: additional?.telegramUsername,
    ...additional?.socialProfiles,
  };
  return SOCIAL_NETWORKS.flatMap((network): SocialLink[] => {
    const handle = handles[network.key]?.trim();
    return handle
      ? [{ key: network.key, label: network.label, url: `${network.base}${handle}` }]
      : [];
  });
};

export const contactSince = (createdAt: number | null | undefined, locale: string): string =>
  createdAt
    ? new Intl.DateTimeFormat(locale.replace('_', '-'), {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      }).format(new Date(createdAt * MILLISECONDS))
    : '';

export const conversationInfo = (conversation: Conversation) => {
  const { browser, initiatedAt, referer } = conversation.additionalAttributes ?? {};
  return [
    { labelKey: 'CONVERSATION_DETAILS.CONVERSATION_ID', value: `${conversation.id}` },
    { labelKey: 'CONVERSATION_DETAILS.INITIATED_AT', value: initiatedAt?.timestamp ?? '' },
    { labelKey: 'CONVERSATION_DETAILS.INITIATED_FROM', value: referer ?? '' },
    {
      labelKey: 'CONVERSATION_DETAILS.BROWSER',
      value: [browser?.browserName, browser?.browserVersion].filter(Boolean).join(' '),
    },
    {
      labelKey: 'CONVERSATION_DETAILS.OPERATING_SYSTEM',
      value: [browser?.platformName, browser?.platformVersion].filter(Boolean).join(' '),
    },
    {
      labelKey: 'CONVERSATION_DETAILS.IP_ADDRESS',
      value: conversation.meta?.sender?.additionalAttributes?.createdAtIp ?? '',
    },
  ].filter(row => row.value);
};

export const toggleLabel = (labels: string[], title: string): string[] =>
  labels.includes(title) ? labels.filter(label => label !== title) : [...labels, title];

export const deleteWarningParts = (contact: ContactRecord) =>
  [
    { key: 'SIDE_PANEL.ACTIVE_OPPORTUNITIES', count: contact.activeSalesOpportunitiesCount ?? 0 },
    {
      key: 'SIDE_PANEL.ARCHIVED_OPPORTUNITIES',
      count: contact.archivedSalesOpportunitiesCount ?? 0,
    },
  ].filter(part => part.count > 0);
