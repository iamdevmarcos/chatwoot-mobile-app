import { useCallback, useEffect, useState } from 'react';

import { useAppDispatch, useAppSelector } from '@/hooks';
import {
  createContactNote,
  deleteContactNote,
  fetchContactNotes,
  fetchContactRecord,
  mergeContacts,
  updateContactRecord,
} from '@/screens/chat-screen/side-panels/sidePanelApi';
import type { ContactNote, ContactRecord } from '@/screens/chat-screen/side-panels/sidePanelTypes';
import { contactConversationActions } from '@/store/contact/contactConversationActions';
import { selectContactConversations } from '@/store/contact/contactConversationSlice';
import { contactLabelActions } from '@/store/contact/contactLabelActions';
import { selectContactById } from '@/store/contact/contactSelectors';
import { addContact } from '@/store/contact/contactSlice';
import type { Contact } from '@/types';

import { contactRecordFrom } from '../contactPageModel';

export type LoadState = 'loading' | 'ready' | 'failed';

export const useContactPage = (contactId?: number, seed?: Contact | null) => {
  const dispatch = useAppDispatch();
  const stored = useAppSelector(state => (contactId ? selectContactById(state, contactId) : null));
  const conversations = useAppSelector(selectContactConversations);
  const [record, setRecord] = useState<ContactRecord | null>(null);
  const [notes, setNotes] = useState<ContactNote[]>([]);
  const [contactState, setContactState] = useState<LoadState>('loading');
  const [notesState, setNotesState] = useState<LoadState>('loading');
  const [conversationsState, setConversationsState] = useState<LoadState>('loading');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    setRecord(null);
    setNotes([]);
    setContactState('loading');
    setNotesState('loading');
    setConversationsState('loading');
    if (!contactId) {
      setContactState('failed');
      return undefined;
    }
    let active = true;
    fetchContactRecord(contactId)
      .then(next => {
        if (!active) return;
        setRecord(next);
        setContactState('ready');
        dispatch(addContact(next as Contact));
      })
      .catch(() => active && setContactState('failed'));
    fetchContactNotes(contactId)
      .then(next => {
        if (!active) return;
        setNotes(next);
        setNotesState('ready');
      })
      .catch(() => active && setNotesState('failed'));
    dispatch(contactConversationActions.getContactConversations({ contactId }))
      .unwrap()
      .then(() => active && setConversationsState('ready'))
      .catch(() => active && setConversationsState('failed'));
    dispatch(contactLabelActions.getContactLabels({ contactId }));
    return () => {
      active = false;
    };
  }, [attempt, contactId, dispatch]);

  const reload = useCallback(() => setAttempt(current => current + 1), []);

  const update = async (body: Record<string, unknown>) => {
    if (!contactId) return;
    const next = await updateContactRecord(contactId, body);
    setRecord(next);
    dispatch(addContact(next as Contact));
  };

  const addNote = async (content: string) => {
    if (!contactId) return;
    const note = await createContactNote(contactId, content);
    setNotes(current => [note, ...current]);
  };

  const removeNote = async (noteId: number) => {
    if (!contactId) return;
    await deleteContactNote(contactId, noteId);
    setNotes(current => current.filter(note => note.id !== noteId));
  };

  const mergeWith = async (otherId: number) => {
    if (!contactId) return;
    await mergeContacts(contactId, otherId);
    reload();
  };

  return {
    contact: record ?? contactRecordFrom(stored) ?? contactRecordFrom(seed),
    notes,
    conversations: (contactId ? conversations[contactId] : undefined) ?? [],
    contactState,
    notesState,
    conversationsState,
    reload,
    update,
    addNote,
    removeNote,
    mergeWith,
  };
};
