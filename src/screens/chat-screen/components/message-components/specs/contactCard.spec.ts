import { apiService } from '@/services/APIService';

import {
  canSaveSharedContact,
  contactDigits,
  saveSharedContact,
  sharedContactFromAttachment,
} from '../contactCard';

jest.mock('@/services/APIService', () => ({
  apiService: {
    post: jest.fn(),
  },
}));

const phone = '+55 62 3506-9800';

describe('sharedContactFromAttachment', () => {
  it('reads the display name and the phone from the card', () => {
    expect(
      sharedContactFromAttachment({
        fallbackTitle: phone,
        meta: { displayName: 'Padre Valdeilson', avatarUrl: 'https://cdn/pv.jpg' },
      }),
    ).toEqual({
      name: 'Padre Valdeilson',
      phone,
      avatarUrl: 'https://cdn/pv.jpg',
    });
  });

  it('builds the name from first and last when there is no display name', () => {
    expect(
      sharedContactFromAttachment({
        fallbackTitle: phone,
        meta: { firstName: 'Padre', lastName: 'Valdeilson' },
      }).name,
    ).toBe('Padre Valdeilson');
  });

  it('falls back to the phone when the card has no name', () => {
    expect(sharedContactFromAttachment({ fallbackTitle: phone }).name).toBe(phone);
    expect(sharedContactFromAttachment({ fallbackTitle: '   ' }).name).toBe('');
  });
});

describe('canSaveSharedContact', () => {
  it('allows a phone and refuses an empty card', () => {
    expect(contactDigits(phone)).toBe('556235069800');
    expect(canSaveSharedContact(phone)).toBe(true);
    expect(canSaveSharedContact('')).toBe(false);
    expect(canSaveSharedContact('abc')).toBe(false);
  });
});

describe('saveSharedContact', () => {
  const post = apiService.post as jest.Mock;

  beforeEach(() => {
    post.mockReset();
  });

  it('opens the contact that already has this phone', async () => {
    post.mockResolvedValueOnce({
      data: { payload: [{ id: 9, name: 'Padre Valdeilson', phone_number: '+556235069800' }] },
    });

    const result = await saveSharedContact({ name: 'Padre Valdeilson', phone, avatarUrl: null });

    expect(post).toHaveBeenCalledTimes(1);
    expect(result.created).toBe(false);
    expect(result.contact.id).toBe(9);
    expect(result.contact.phoneNumber).toBe('+556235069800');
  });

  it('creates the contact when the phone is new', async () => {
    post.mockResolvedValueOnce({ data: { payload: [] } }).mockResolvedValueOnce({
      data: {
        payload: { contact: { id: 12, name: 'Padre Valdeilson', phone_number: '+556235069800' } },
      },
    });

    const result = await saveSharedContact({ name: 'Padre Valdeilson', phone, avatarUrl: null });

    expect(post).toHaveBeenCalledTimes(2);
    expect(post.mock.calls[1][0]).toBe('contacts');
    expect(post.mock.calls[1][1]).toEqual({
      name: 'Padre Valdeilson',
      phone_number: '+556235069800',
    });
    expect(result.created).toBe(true);
    expect(result.contact.id).toBe(12);
  });

  it('rejects when the account cannot save the contact', async () => {
    post.mockRejectedValueOnce(new Error('offline'));

    await expect(
      saveSharedContact({ name: 'Padre Valdeilson', phone, avatarUrl: null }),
    ).rejects.toThrow('offline');
  });
});
