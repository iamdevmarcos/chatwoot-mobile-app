import React, { useMemo, useRef } from 'react';

import type { SheetRef } from '@/components-next/common/sheet/Sheet';
import { useAppDispatch, useAppSelector } from '@/hooks';
import {
  selectHasActiveCall,
  selectHasIncomingCall,
  selectPlacingCall,
} from '@/store/call/callSelectors';
import type { CallerSnapshot } from '@/store/call/callTypes';
import { selectAllInboxes } from '@/store/inbox/inboxSelectors';
import { placeOutboundCall } from '@/utils/placeOutboundCall';
import { openNumber } from '@/utils/urlUtils';

import { ContactCallSheet } from '../components/ContactCallSheet';
import { buildContactCallOptions, type ContactCallOption } from '../utils/contactCallOptions';

type ContactCallParams = {
  phoneNumber?: string | null;
  contactId?: number;
  conversation?: { id: number; inboxId?: number } | null;
  caller?: CallerSnapshot | null;
};

export const useContactCall = ({
  phoneNumber,
  contactId,
  conversation,
  caller,
}: ContactCallParams) => {
  const dispatch = useAppDispatch();
  const inboxes = useAppSelector(selectAllInboxes);
  const hasActiveCall = useAppSelector(selectHasActiveCall);
  const hasIncomingCall = useAppSelector(selectHasIncomingCall);
  const placingCall = useAppSelector(selectPlacingCall);
  const callSheetRef = useRef<SheetRef>(null);
  const pickedOption = useRef<ContactCallOption | null>(null);

  const options = useMemo(
    () => (contactId ? buildContactCallOptions(inboxes, conversation, !!phoneNumber) : []),
    [contactId, inboxes, conversation, phoneNumber],
  );

  const callThrough = (option: ContactCallOption) => {
    if (option.type === 'dialer') {
      if (phoneNumber) openNumber({ phoneNumber });
      return;
    }
    placeOutboundCall(dispatch, {
      provider: option.provider,
      inboxId: option.inbox.id,
      conversationId: option.conversationId,
      contactId,
      caller,
    });
  };

  const call = () => {
    if (options.length > 1) {
      callSheetRef.current?.present();
      return;
    }
    if (options[0]) callThrough(options[0]);
  };

  // Native sheets otherwise cover call screens.
  const pick = (option: ContactCallOption) => {
    pickedOption.current = option;
    callSheetRef.current?.dismiss();
  };

  const callPicked = () => {
    const option = pickedOption.current;
    pickedOption.current = null;
    if (option) callThrough(option);
  };

  return {
    call,
    canCall: options.length > 0 && !hasActiveCall && !hasIncomingCall && !placingCall,
    callSheet:
      options.length > 1 ? (
        <ContactCallSheet
          ref={callSheetRef}
          options={options}
          onSelect={pick}
          onDismiss={callPicked}
        />
      ) : null,
  };
};
