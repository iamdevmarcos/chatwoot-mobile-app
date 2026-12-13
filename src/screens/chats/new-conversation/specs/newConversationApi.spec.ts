import { apiService } from '@/services/APIService';
import type { Inbox } from '@/types/Inbox';

import {
  ComposeRequestError,
  createComposeContact,
  createComposeConversation,
  fetchContactableInboxes,
  fetchOpportunityConfiguration,
  searchComposeContacts,
} from '../newConversationApi';

jest.mock('@/services/APIService', () => ({
  apiService: {
    get: jest.fn(),
    post: jest.fn(),
  },
}));

const quiet = expect.objectContaining({ silent: true });

describe('new conversation api', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('searches contacts and keeps only those with a phone or email', async () => {
    (apiService.get as jest.Mock).mockResolvedValueOnce({
      data: {
        payload: [
          {
            id: 1,
            name: 'Maria',
            phone_number: '+5511999',
            email: null,
            thumbnail: 'https://cdn.cria.chat/maria.jpg',
          },
          { id: 2, name: 'Sem canal', phone_number: null, email: null },
        ],
      },
    });

    const contacts = await searchComposeContacts('maria');
    expect(apiService.get).toHaveBeenCalledWith(
      'contacts/search',
      expect.objectContaining({
        params: { q: 'maria', include_contact_inboxes: false },
        silent: true,
      }),
    );
    expect(contacts).toEqual([
      {
        id: 1,
        name: 'Maria',
        phoneNumber: '+5511999',
        email: null,
        thumbnail: 'https://cdn.cria.chat/maria.jpg',
      },
    ]);
  });

  it('surfaces the server message when the search fails', async () => {
    (apiService.get as jest.Mock).mockRejectedValueOnce({
      response: { data: { error: 'Sem permissão' } },
    });
    await expect(searchComposeContacts('maria')).rejects.toThrow('Sem permissão');
  });

  it('creates a conversation with the same payload the platform sends', async () => {
    (apiService.post as jest.Mock).mockResolvedValueOnce({
      data: { id: 42, meta: { assignee: { id: 9, name: 'Ana' } } },
    });
    const body = {
      inbox_id: 4,
      contact_id: 3,
      source_id: '+5511999',
      assignee_id: 9,
      message: { content: 'Oi' },
    };

    const created = await createComposeConversation(body);
    expect(apiService.post).toHaveBeenCalledWith('conversations', body, quiet);
    expect(created).toEqual({ id: 42, assigneeId: 9, assigneeName: 'Ana' });
  });

  it('surfaces the server message when creating a conversation fails', async () => {
    (apiService.post as jest.Mock).mockRejectedValueOnce({
      response: { data: { message: 'Assignment is not allowed for this user' } },
    });
    await expect(
      createComposeConversation({
        inbox_id: 4,
        contact_id: 3,
        source_id: '+5511999',
        assignee_id: 9,
        message: { content: 'Oi' },
      }),
    ).rejects.toThrow('Assignment is not allowed for this user');
  });

  it('keeps the assignee and team when the contact already has a conversation', async () => {
    (apiService.post as jest.Mock).mockRejectedValueOnce({
      response: {
        data: {
          error: 'A conversation already exists for this contact and belongs to another team',
          assignee_name: 'Pedro da Cria Chat',
          team_name: 'vendas',
        },
      },
    });

    await expect(
      createComposeConversation({
        inbox_id: 4,
        contact_id: 3,
        source_id: '+5511999',
        assignee_id: 9,
        message: { content: 'Oi' },
      }),
    ).rejects.toMatchObject({
      name: 'ComposeRequestError',
      message: 'A conversation already exists for this contact and belongs to another team',
      assigneeName: 'Pedro da Cria Chat',
      teamName: 'vendas',
    });
    expect(ComposeRequestError).toBeDefined();
  });

  it('creates a contact and merges contactable inboxes with the stored channel', async () => {
    (apiService.post as jest.Mock).mockResolvedValueOnce({
      data: { payload: { contact: { id: 8, name: 'Maria', email: 'maria@cria.chat' } } },
    });
    (apiService.get as jest.Mock).mockResolvedValueOnce({
      data: {
        payload: [{ source_id: 'maria@cria.chat', inbox: { id: 1, name: 'slim' } }],
      },
    });

    const contact = await createComposeContact('maria@cria.chat');
    const inboxes = await fetchContactableInboxes(contact.id, [
      { id: 1, name: 'Comercial', channelType: 'Channel::Email', email: 'oi@cria.chat' },
    ] as Inbox[]);

    expect(apiService.post).toHaveBeenCalledWith(
      'contacts',
      { name: 'Maria', email: 'maria@cria.chat' },
      quiet,
    );
    expect(inboxes[0]).toMatchObject({
      id: 1,
      name: 'Comercial',
      sourceId: 'maria@cria.chat',
      email: 'oi@cria.chat',
    });
  });

  it('returns no opportunity when the channel has none or the request fails', async () => {
    (apiService.get as jest.Mock).mockResolvedValueOnce({ data: { data: null } });
    await expect(fetchOpportunityConfiguration(4)).resolves.toBeNull();

    (apiService.get as jest.Mock).mockRejectedValueOnce(new Error('network'));
    await expect(fetchOpportunityConfiguration(4)).resolves.toBeNull();
  });
});
