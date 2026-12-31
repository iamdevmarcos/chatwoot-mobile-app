import type { RootState } from '@/store';
import { inboxAdapter } from './inboxSlice';

export const selectInboxesState = (state: RootState) => state.inboxes;

export const { selectAll: selectAllInboxes, selectById: selectInboxById } =
  inboxAdapter.getSelectors<RootState>(selectInboxesState);
