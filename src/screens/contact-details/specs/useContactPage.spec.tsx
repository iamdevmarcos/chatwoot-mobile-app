import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';

import * as api from '@/screens/chat-screen/side-panels/sidePanelApi';

import { useContactPage } from '../hooks/useContactPage';

const mockDispatch = jest.fn();

jest.mock('@/hooks', () => ({
  useAppDispatch: () => mockDispatch,
  useAppSelector: (selector: (state: unknown) => unknown) => selector({}),
}));
jest.mock('@/screens/chat-screen/side-panels/sidePanelApi');
jest.mock('@/store/contact/contactConversationActions', () => ({
  contactConversationActions: { getContactConversations: () => ({ type: 'conversations' }) },
}));
jest.mock('@/store/contact/contactConversationSlice', () => ({
  selectContactConversations: () => ({ 5: [{ id: 1 }] }),
}));
jest.mock('@/store/contact/contactLabelActions', () => ({
  contactLabelActions: { getContactLabels: () => ({ type: 'labels' }) },
}));
jest.mock('@/store/contact/contactSelectors', () => ({ selectContactById: () => undefined }));
jest.mock('@/store/contact/contactSlice', () => ({
  addContact: (contact: unknown) => ({ type: 'add', contact }),
}));

const service = jest.mocked(api);
const record = { id: 5, name: 'Ana', customAttributes: {}, additionalAttributes: {} } as never;
let page: ReturnType<typeof useContactPage>;

const Probe = ({ id }: { id?: number }) => {
  page = useContactPage(id);
  return null;
};

const mount = (id?: number) =>
  act(async () => {
    TestRenderer.create(<Probe id={id} />);
  });

describe('useContactPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockDispatch.mockReturnValue({ unwrap: () => Promise.resolve() });
    service.fetchContactRecord.mockResolvedValue(record);
    service.fetchContactNotes.mockResolvedValue([{ id: 1, content: 'a' }] as never);
  });

  it('loads contact, notes and conversations', async () => {
    await mount(5);
    expect(page.contact?.name).toBe('Ana');
    expect(page.notes).toHaveLength(1);
    expect(page.conversations).toEqual([{ id: 1 }]);
    expect([page.contactState, page.notesState, page.conversationsState]).toEqual([
      'ready',
      'ready',
      'ready',
    ]);
  });

  it('keeps the contact when only the notes fail', async () => {
    service.fetchContactNotes.mockRejectedValue(new Error('x'));
    await mount(5);
    expect(page.contactState).toBe('ready');
    expect(page.notesState).toBe('failed');
  });

  it('fails without a contact id and recovers from an error on reload', async () => {
    await mount(undefined);
    expect(page.contactState).toBe('failed');
    service.fetchContactRecord.mockRejectedValueOnce(new Error('x'));
    await mount(5);
    expect(page.contactState).toBe('failed');
    await act(async () => page.reload());
    expect(page.contactState).toBe('ready');
  });

  it('adds and removes notes', async () => {
    service.createContactNote.mockResolvedValue({ id: 2, content: 'b' } as never);
    await mount(5);
    await act(async () => page.addNote('b'));
    expect(page.notes.map(note => note.id)).toEqual([2, 1]);
    await act(async () => page.removeNote(1));
    expect(page.notes.map(note => note.id)).toEqual([2]);
  });

  it('keeps a note when its deletion fails', async () => {
    service.deleteContactNote.mockRejectedValue(new Error('x'));
    await mount(5);
    await expect(page.removeNote(1)).rejects.toThrow('x');
    expect(page.notes).toHaveLength(1);
  });

  it('merges the other contact into this one and reloads', async () => {
    await mount(5);
    await act(async () => page.mergeWith(8));
    expect(service.mergeContacts).toHaveBeenCalledWith(5, 8);
    expect(service.fetchContactRecord).toHaveBeenCalledTimes(2);
  });
});
