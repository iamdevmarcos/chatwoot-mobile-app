import type { Inbox } from '@/types/Inbox';
import type { WhatsAppMessageTemplate } from '@/types/MessageTemplate';

import {
  assignmentCopy,
  buildConversationBody,
  channelCaptionKey,
  composeAction,
  composeBlock,
  isTeamConflict,
  showRestrictedCopy,
  conflictAssignment,
  contactCreatePayload,
  contactInitials,
  contactPhotoUri,
  inboxLabel,
  mergeContactableInboxes,
  pickStageId,
  reachableContacts,
  shouldOfferNewContact,
  templatesForNewConversation,
  toComposeContact,
  type ContactableInbox,
} from '../newConversationModel';

const approvedTemplate = {
  id: '10',
  name: 'hello',
  status: 'approved',
  category: 'UTILITY',
  language: 'pt_BR',
  components: [{ type: 'BODY' as const, text: 'Oi' }],
};

function inbox(overrides: Partial<ContactableInbox> = {}): ContactableInbox {
  return {
    id: 4,
    name: 'WhatsApp',
    sourceId: 'whatsapp:+5511999999999',
    channelType: 'Channel::Whatsapp',
    provider: 'whatsapp_cloud',
    phoneNumber: '+5511888888888',
    lockToSingleConversation: true,
    whatsappBlocked: false,
    hiddenMessageTemplateIds: [],
    ...overrides,
  };
}

describe('new conversation model', () => {
  it('builds a contact from a phone or email and hides a duplicate', () => {
    expect(contactCreatePayload(' maria@cria.chat ')).toEqual({
      name: 'Maria',
      email: 'maria@cria.chat',
    });
    expect(contactCreatePayload('+55 11 99999-9999')).toEqual({
      name: '5511999999999',
      phone_number: '+5511999999999',
    });
    expect(contactInitials('Maria Silva')).toBe('MS');
    expect(
      shouldOfferNewContact('+5511999999999', [
        toComposeContact({ id: 1, name: 'Maria', phoneNumber: '+5511999999999', email: null }),
      ]),
    ).toBe(false);
    expect(shouldOfferNewContact('nova@cria.chat', [])).toBe(true);
  });

  it('rejects a name, a short phone and an invalid email', () => {
    expect(contactCreatePayload('Maria')).toBeNull();
    expect(contactCreatePayload('+5511')).toBeNull();
    expect(contactCreatePayload('maria@')).toBeNull();
    expect(reachableContacts([toComposeContact({ id: 1, name: 'Sem canal' })])).toEqual([]);
    expect(contactInitials('   ')).toBe('');
  });

  it('merges contactable inboxes with the stored channel and sorts email first', () => {
    const known = [
      {
        id: 2,
        name: 'WhatsApp Vendas',
        channelType: 'Channel::Whatsapp',
        provider: 'whatsapp_cloud',
        phoneNumber: '+55110000',
        lockToSingleConversation: false,
        messageTemplates: [approvedTemplate],
        hiddenMessageTemplateIds: ['99'],
      },
      {
        id: 1,
        name: 'Comercial',
        channelType: 'Channel::Email',
        email: 'oi@cria.chat',
        lockToSingleConversation: true,
      },
    ] as Inbox[];

    const merged = mergeContactableInboxes(
      [
        { sourceId: 'whatsapp:+5511999', whatsappBlocked: true, inbox: { id: 2, name: 'slim' } },
        { sourceId: '', inbox: { id: 3, name: 'sem origem' } },
        { sourceId: 'oi@cria.chat', inbox: { id: 1, name: 'slim mail' } },
      ],
      known,
    );

    expect(merged.map(item => item.id)).toEqual([1, 2]);
    expect(merged[0]).toMatchObject({
      name: 'Comercial',
      email: 'oi@cria.chat',
      lockToSingleConversation: true,
    });
    expect(merged[1]).toMatchObject({
      name: 'WhatsApp Vendas',
      sourceId: 'whatsapp:+5511999',
      whatsappBlocked: true,
      lockToSingleConversation: false,
      phoneNumber: '+55110000',
    });
    expect(inboxLabel(merged[0]!)).toBe('Comercial (oi@cria.chat)');
    expect(inboxLabel(merged[1]!)).toBe('WhatsApp Vendas (+55110000)');
    expect(channelCaptionKey('Channel::Whatsapp')).toBe('whatsapp');
  });

  it('hides a stored template and keeps an approved one', () => {
    const hidden = { ...approvedTemplate, id: '99', name: 'hidden' };
    const visible = templatesForNewConversation(
      inbox({
        messageTemplates: [approvedTemplate, hidden] as WhatsAppMessageTemplate[],
        hiddenMessageTemplateIds: ['99'],
      }),
    );
    expect(visible.map(template => template.name)).toEqual(['hello']);
    expect(
      templatesForNewConversation(
        inbox({
          messageTemplates: {} as unknown as WhatsAppMessageTemplate[],
          hiddenMessageTemplateIds: {} as unknown as string[],
        }),
      ),
    ).toEqual([]);
  });

  it('sends a WhatsApp template and an email with subject and opportunity', () => {
    const template = {
      message: 'Oi',
      templateParams: { name: 'hello', language: 'pt_BR', processed_params: {} },
    };
    expect(
      composeBlock({
        contactId: 3,
        inbox: inbox(),
        assigneeId: 9,
        message: '',
        subject: '',
        template: null,
        existing: false,
        opportunity: null,
        createOpportunity: false,
        stageId: null,
      }),
    ).toBe('template');
    expect(composeAction('template')).toBe('template');

    const email = inbox({
      id: 1,
      channelType: 'Channel::Email',
      sourceId: 'ana@cria.chat',
      email: 'oi@cria.chat',
      provider: undefined,
    });
    expect(
      buildConversationBody({
        contactId: 3,
        inbox: email,
        assigneeId: 9,
        message: 'Olá',
        subject: 'Proposta',
        template: null,
        opportunity: { boardName: 'Vendas', defaultStageId: 7, stages: [] },
        createOpportunity: true,
        stageId: 7,
      }),
    ).toEqual({
      inbox_id: 1,
      contact_id: 3,
      source_id: 'ana@cria.chat',
      assignee_id: 9,
      message: { content: 'Olá' },
      additional_attributes: { mail_subject: 'Proposta' },
      create_sales_opportunity: true,
      sales_opportunity_column_id: 7,
    });
    expect(
      buildConversationBody({
        contactId: 3,
        inbox: inbox({ provider: 'avisa', sourceId: '+5511999999999' }),
        assigneeId: 9,
        message: 'Oi',
        subject: '',
        template,
        opportunity: null,
        createOpportunity: false,
        stageId: null,
      }).message,
    ).toEqual({ content: 'Oi' });
    expect(
      buildConversationBody({
        contactId: 3,
        inbox: inbox(),
        assigneeId: 9,
        message: '',
        subject: '',
        template,
        opportunity: null,
        createOpportunity: false,
        stageId: null,
      }).message,
    ).toEqual({ content: 'Oi', template_params: template.templateParams });
  });

  it('blocks a send when the message, subject, stage or existing conversation is missing', () => {
    const base = {
      contactId: 3,
      assigneeId: 9,
      message: '',
      subject: '',
      template: null,
      existing: false,
      opportunity: null,
      createOpportunity: true,
      stageId: null,
    };
    expect(composeBlock({ ...base, inbox: null })).toBe('inbox');
    expect(composeBlock({ ...base, inbox: inbox({ whatsappBlocked: true }) })).toBe('blocked');
    expect(composeBlock({ ...base, inbox: inbox(), existing: true })).toBe('existing');
    expect(composeAction('existing')).toBe('open');
    expect(
      composeBlock({
        ...base,
        inbox: inbox({ channelType: 'Channel::Email' }),
        message: 'Oi',
        opportunity: { boardName: 'Vendas', defaultStageId: null, stages: [] },
      }),
    ).toBe('stage');
    expect(
      composeBlock({
        ...base,
        inbox: inbox({ channelType: 'Channel::Email' }),
        message: 'Oi',
        createOpportunity: false,
      }),
    ).toBe('subject');
    expect(
      composeBlock({
        ...base,
        inbox: inbox({ channelType: 'Channel::Api', provider: undefined }),
        subject: 'x',
      }),
    ).toBe('message');
    expect(composeAction('message')).toBe('blocked');
    expect(
      isTeamConflict('A conversation already exists for this contact and belongs to another team'),
    ).toBe(true);
    expect(isTeamConflict('Assignment is not allowed for this user')).toBe(false);
    expect(assignmentCopy('Pedro da Cria Chat', 'vendas')).toEqual({
      key: 'assigned_team',
      assigneeName: 'Pedro da Cria Chat',
      teamName: 'vendas',
    });
    expect(assignmentCopy(null, null, true)).toEqual({ key: 'unassigned' });
    expect(assignmentCopy(null, null)).toBeNull();
    expect(showRestrictedCopy(false, 9, 4)).toBe(true);
    expect(showRestrictedCopy(true, null, 4)).toBe(true);
    expect(showRestrictedCopy(false, 4, 4)).toBe(false);
    expect(showRestrictedCopy(false, null, 4)).toBe(false);
    expect(
      conflictAssignment({
        error: 'A conversation already exists for this contact and belongs to another team',
        assignee_name: 'Pedro da Cria Chat',
        team_name: 'vendas',
      }),
    ).toEqual({ assigneeName: 'Pedro da Cria Chat', teamName: 'vendas' });
    expect(conflictAssignment({ error: 'Assignment is not allowed for this user' })).toEqual({
      assigneeName: null,
      teamName: null,
    });
    expect(contactPhotoUri('https://cdn.cria.chat/a.jpg', 'https://app.cria.chat')).toBe(
      'https://cdn.cria.chat/a.jpg',
    );
    expect(contactPhotoUri('/rails/active_storage/blobs/a.jpg', 'https://app.cria.chat/')).toBe(
      'https://app.cria.chat/rails/active_storage/blobs/a.jpg',
    );
    expect(contactPhotoUri('  ', 'https://app.cria.chat')).toBeNull();
    expect(contactPhotoUri(1, 'https://app.cria.chat')).toBeNull();
    expect(contactPhotoUri('/rails/a.jpg', null)).toBeNull();
    expect(
      pickStageId(
        [
          {
            id: 1,
            name: 'Gia',
            settings: { entryAction: { type: 'gia_campaign', enabled: true } },
          },
          { id: 2, name: 'Novo' },
        ],
        false,
        1,
      ),
    ).toBe(2);
  });
});
