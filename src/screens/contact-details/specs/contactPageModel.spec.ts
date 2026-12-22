import type { ContactRecord } from '@/screens/chat-screen/side-panels/sidePanelTypes';
import type { Conversation, CustomAttribute } from '@/types';

import {
  attributeRows,
  contactRecordFrom,
  contactSince,
  contactTabs,
  conversationCountLabel,
  conversationInfo,
  deleteWarningParts,
  socialLinks,
  splitConversations,
  statusPills,
  toggleLabel,
} from '../contactPageModel';

const conversation = (id: number, lastActivityAt = id) =>
  ({ id, lastActivityAt, additionalAttributes: {}, meta: {} }) as Conversation;

describe('contactPageModel', () => {
  it('hides the service tab without a conversation', () => {
    expect(contactTabs(true)).toEqual(['service', 'contact', 'conversations']);
    expect(contactTabs(false)).toEqual(['contact', 'conversations']);
  });

  it('names the selected status as a state and the others as actions', () => {
    const pills = statusPills('open');
    expect(pills.map(pill => pill.labelKey)).toEqual([
      'CONTACT_PAGE.STATUS.OPEN',
      'CONTACT_PAGE.SET_STATUS.PENDING',
      'CONTACT_PAGE.SET_STATUS.SNOOZED',
      'CONTACT_PAGE.SET_STATUS.RESOLVED',
    ]);
    expect(statusPills().some(pill => pill.selected)).toBe(false);
  });

  it('separates the current conversation and sorts the others by activity', () => {
    const result = splitConversations(
      [conversation(1), conversation(3), conversation(2)],
      conversation(3),
    );
    expect(result.current?.id).toBe(3);
    expect(result.others.map(item => item.id)).toEqual([2, 1]);
    expect(splitConversations([], null)).toEqual({ current: null, others: [] });
  });

  it('marks the count as open ended at the API limit', () => {
    expect(conversationCountLabel(4)).toBe('4');
    expect(conversationCountLabel(20)).toBe('20+');
  });

  it('keeps every attribute, filled ones first', () => {
    const attributes = [
      { attributeKey: 'lead_source' },
      { attributeKey: 'is_vip' },
    ] as CustomAttribute[];
    const rows = attributeRows(attributes, { isVip: false });
    expect(rows.map(row => [row.attribute.attributeKey, row.value])).toEqual([
      ['is_vip', 'false'],
      ['lead_source', ''],
    ]);
    expect(attributeRows(attributes, undefined)).toHaveLength(2);
  });

  it('fills missing attribute maps of a stored contact', () => {
    expect(contactRecordFrom(null)).toBeNull();
    expect(contactRecordFrom({ id: 1 } as never)).toEqual({
      id: 1,
      customAttributes: {},
      additionalAttributes: {},
    });
  });

  it('lists only social networks with a handle', () => {
    expect(socialLinks({ twitterScreenName: 'ana', socialProfiles: { github: ' ' } })).toEqual([
      { key: 'twitter', label: 'X', url: 'https://x.com/ana' },
    ]);
    expect(socialLinks(undefined)).toEqual([]);
  });

  it('formats the contact date and tolerates its absence', () => {
    expect(contactSince(1767268800, 'pt_BR')).toMatch(/^\d{2}\/\d{2}\/\d{4}$/);
    expect(contactSince(null, 'pt_BR')).toBe('');
  });

  it('omits conversation details that are missing', () => {
    expect(conversationInfo(conversation(9))).toEqual([
      { labelKey: 'CONVERSATION_DETAILS.CONVERSATION_ID', value: '9' },
    ]);
  });

  it('toggles a label', () => {
    expect(toggleLabel(['a'], 'b')).toEqual(['a', 'b']);
    expect(toggleLabel(['a', 'b'], 'a')).toEqual(['b']);
  });

  it('warns only about existing opportunities', () => {
    expect(
      deleteWarningParts({
        activeSalesOpportunitiesCount: 2,
        archivedSalesOpportunitiesCount: 0,
      } as ContactRecord),
    ).toEqual([{ key: 'SIDE_PANEL.ACTIVE_OPPORTUNITIES', count: 2 }]);
  });
});
