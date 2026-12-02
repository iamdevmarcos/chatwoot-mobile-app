import i18n from '@/i18n';
import { getUuid } from '@/utils/messageUtils';
import { isTransportError } from '@/utils/sentryUtils';
import { showToast } from '@/utils/toastUtils';

import { getIsOnline } from './networkReachability';
import { enqueueOutbox, type OfflineOutboxEntry } from './offlineOutboxSlice';

type OutboxDraft = Omit<OfflineOutboxEntry, 'id'> & { id?: string };

export const offlineAction = (entry: OutboxDraft) => {
  showToast({ message: i18n.t('CONVERSATION.ACTION_SCHEDULED') });
  return enqueueOutbox({
    ...entry,
    id: entry.id ?? getUuid(),
  } as OfflineOutboxEntry);
};

export const runWhenOnline = async <T>(
  request: () => Promise<T>,
  whenOffline: () => T,
): Promise<T> => {
  if (!getIsOnline()) return whenOffline();
  try {
    return await request();
  } catch (error) {
    if (isTransportError(error)) return whenOffline();
    throw error;
  }
};
