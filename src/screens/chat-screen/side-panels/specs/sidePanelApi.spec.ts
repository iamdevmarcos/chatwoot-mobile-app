import { apiService } from '@/services/APIService';

import {
  fetchCommercialSidebar,
  fetchContactRecord,
  fetchSalesMethodChecklist,
} from '../sidePanelApi';

jest.mock('@/services/APIService', () => ({
  apiService: {
    get: jest.fn(),
    post: jest.fn(),
    patch: jest.fn(),
    delete: jest.fn(),
  },
}));

describe('sidePanelApi', () => {
  it('loads a contact from the payload', async () => {
    (apiService.get as jest.Mock).mockResolvedValueOnce({
      data: {
        payload: {
          id: 3,
          name: 'Pedro Russo',
          phone_number: '+5511999',
          custom_attributes: { plan: 'gold' },
          additional_attributes: { country: 'Brazil', country_code: 'BR' },
        },
      },
    });

    const contact = await fetchContactRecord(3);
    expect(apiService.get).toHaveBeenCalledWith(
      'contacts/3?include_contact_inboxes=false',
      expect.objectContaining({ silent: true }),
    );
    expect(contact.name).toBe('Pedro Russo');
    expect(contact.phoneNumber).toBe('+5511999');
    expect(contact.additionalAttributes.countryCode).toBe('BR');
    expect(contact.customAttributes.plan).toBe('gold');
  });

  it('surfaces the server message when the contact request fails', async () => {
    (apiService.get as jest.Mock).mockRejectedValueOnce({
      response: { data: { error: 'Contato não encontrado' } },
    });
    await expect(fetchContactRecord(9)).rejects.toThrow('Contato não encontrado');
  });

  it('loads the commercial sidebar for the conversation', async () => {
    (apiService.get as jest.Mock).mockResolvedValueOnce({
      data: {
        data: {
          is_whatsapp_cloud: true,
          opportunities: [{ id: 1, title: 'testeapi1' }],
          stages: [{ id: 2, name: 'Service', board_id: 4, board_name: 'Vendas' }],
        },
      },
    });

    const sidebar = await fetchCommercialSidebar(15);
    expect(apiService.get).toHaveBeenCalledWith(
      'kanban/opportunities/sidebar',
      expect.objectContaining({
        params: { conversation_id: 15, context: 'contact' },
      }),
    );
    expect(sidebar.isWhatsappCloud).toBe(true);
    expect(sidebar.opportunities[0].title).toBe('testeapi1');
    expect(sidebar.stages[0].boardName).toBe('Vendas');
  });

  it('uses a fallback code when the checklist request fails without a message', async () => {
    (apiService.post as jest.Mock).mockRejectedValueOnce(new Error('network'));
    await expect(fetchSalesMethodChecklist(8)).rejects.toThrow('SALES_METHOD_LOAD');
  });
});
