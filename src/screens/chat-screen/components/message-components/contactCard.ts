import { apiService, type AccountScopedRequestConfig } from '@/services/APIService';
import type { Contact } from '@/types';
import { transformContact } from '@/utils/camelCaseKeys';

export type SharedContactMeta = {
  firstName?: string | null;
  lastName?: string | null;
  displayName?: string | null;
  avatarUrl?: string | null;
  thumbnail?: string | null;
};

export type SharedContactAttachment = {
  fallbackTitle?: string | null;
  meta?: SharedContactMeta | null;
};

export type SharedContact = {
  name: string;
  phone: string;
  avatarUrl: string | null;
};

const quiet = { silent: true } as AccountScopedRequestConfig;

const asContact = (value: unknown): Contact => {
  const contact = transformContact(value ?? {});
  return {
    ...contact,
    additionalAttributes: contact.additionalAttributes ?? {},
    customAttributes: contact.customAttributes ?? {},
  };
};

export const sharedContactFromAttachment = (attachment: SharedContactAttachment): SharedContact => {
  const meta = attachment.meta ?? {};
  const combinedName = [meta.firstName, meta.lastName]
    .map(part => part?.trim())
    .filter(Boolean)
    .join(' ');
  const name = meta.displayName?.trim() || combinedName || attachment.fallbackTitle?.trim() || '';
  const phone = attachment.fallbackTitle?.trim() || '';
  const avatarUrl = meta.avatarUrl?.trim() || meta.thumbnail?.trim() || null;

  return { name, phone, avatarUrl };
};

export const contactDigits = (phone: string) => phone.replace(/\D/g, '');

export const canSaveSharedContact = (phone: string) =>
  phone.replace(/[\s\-A-Za-z]/g, '').length > 0;

type ContactFilterResponse = {
  payload?: Record<string, unknown>[];
};

type ContactCreateResponse = {
  payload?: {
    contact?: Record<string, unknown>;
  };
};

export const saveSharedContact = async (
  contact: SharedContact,
): Promise<{ contact: Contact; created: boolean }> => {
  const digits = contactDigits(contact.phone);
  const filterResponse = await apiService.post<ContactFilterResponse>(
    'contacts/filter',
    {
      payload: [
        {
          attribute_key: 'phone_number',
          filter_operator: 'equal_to',
          values: [digits],
          attribute_model: 'standard',
          custom_attribute_type: '',
        },
      ],
    },
    { ...quiet, params: { include_contact_inboxes: false, page: 1, sort: 'name' } },
  );

  const existing = filterResponse.data.payload?.[0];
  if (existing) {
    return { contact: asContact(existing), created: false };
  }

  const createResponse = await apiService.post<ContactCreateResponse>(
    'contacts',
    {
      name: contact.name || `+${digits}`,
      phone_number: `+${digits}`,
    },
    quiet,
  );

  return {
    contact: asContact(createResponse.data.payload?.contact),
    created: true,
  };
};
