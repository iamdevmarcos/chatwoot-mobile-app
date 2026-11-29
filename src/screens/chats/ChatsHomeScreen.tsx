import React, { ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, Text, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { tailwind } from '@/theme';
import { useAppDispatch, useAppSelector } from '@/hooks';
import { useHaptic, useTabBarHeight } from '@/utils';
import { selectCurrentUserAccountId, selectUserId } from '@/store/auth/authSelectors';
import { conversationActions } from '@/store/conversation/conversationActions';
import {
  getFilteredConversations,
  selectConversationsLoading,
  selectConversationsState,
} from '@/store/conversation/conversationSelectors';
import { clearAllConversations } from '@/store/conversation/conversationSlice';
import { selectFilters, setFilters } from '@/store/conversation/conversationFilterSlice';
import type { FilterState } from '@/store/conversation/conversationFilterSlice';
import type { ConversationPayload } from '@/store/conversation/conversationTypes';
import { selectAllInboxes } from '@/store/inbox/inboxSelectors';
import { selectAllLabels } from '@/store/label/labelSelectors';
import { clearAllContacts } from '@/store/contact/contactSlice';
import { clearAssignableAgents } from '@/store/assignable-agent/assignableAgentSlice';

import { AssigneeChips } from '@/screens/auth/login-preview/AssigneeChips';
import { ConversationRowContainer } from '@/screens/chats/ConversationRowContainer';
import { CameraGlyph, MenuDotsGlyph, PlusGlyph } from '@/screens/auth/login-preview/glyphs';
import {
  AssigneeFilter,
  DEFAULT_INBOX_VIEW,
  InboxView,
} from '@/screens/auth/login-preview/inboxCatalog';
import {
  channelsFromInboxes,
  conversationMatchesView,
  inboxViewCaption,
  labelsOnSidebar,
  queryFromInboxView,
} from '@/screens/chats/conversationListFilters';
import { InboxSheet } from '@/screens/auth/login-preview/InboxSheet';
import { LiquidGlass, liquidGlassEnabled } from '@/screens/auth/login-preview/LiquidGlass';
import { EmptyConversations } from '@/screens/auth/login-preview/EmptyConversations';
import type { Conversation } from '@/types';

const CANVAS = '#FFFFFF';
const INK = '#0C0C0C';
const FOREST = '#083F3A';
const NEON = '#70F250';
const CIRCLE_BORDER = '#E4E4E4';
const ACTION_SIZE = 36;
const FILTER_DOT = 8;

function isDefaultView(view: InboxView) {
  return view.kind === 'conversations' && view.id === 'all';
}

function assigneeFilterToRedux(filter: AssigneeFilter): FilterState['assignee_type'] {
  if (filter === 'mine') return 'me';
  if (filter === 'unassigned') return 'unassigned';
  return 'all';
}

function reduxToAssigneeFilter(value: FilterState['assignee_type']): AssigneeFilter {
  if (value === 'me') return 'mine';
  if (value === 'unassigned') return 'unassigned';
  return 'all';
}

function CircleAction({
  label,
  filled,
  onPress,
  children,
}: {
  label: string;
  filled?: boolean;
  onPress?: () => void;
  children: ReactNode;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={{
        width: ACTION_SIZE,
        height: ACTION_SIZE,
        borderRadius: ACTION_SIZE / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: liquidGlassEnabled ? 'transparent' : filled ? NEON : CANVAS,
        borderWidth: liquidGlassEnabled || filled ? 0 : 1,
        borderColor: CIRCLE_BORDER,
      }}>
      <LiquidGlass radius={ACTION_SIZE / 2} tintColor={filled ? NEON : undefined} />
      {children}
    </Pressable>
  );
}

function ChatsListHeader({
  caption,
  captionDot,
  assignee,
  counts,
  onAssignee,
}: {
  caption: string | null;
  captionDot: string | null;
  assignee: AssigneeFilter;
  counts: Record<AssigneeFilter, number>;
  onAssignee: (value: AssigneeFilter) => void;
}) {
  const INK_MUTED = '#5C5C5C';

  return (
    <View>
      <Text
        style={[
          tailwind.style('font-inter-semibold-20 px-4'),
          { color: INK, fontSize: 34, lineHeight: 40, letterSpacing: -0.6 },
        ]}>
        Conversas
      </Text>
      {caption ? (
        <View style={tailwind.style('flex-row items-center px-4 mt-0.5')}>
          {captionDot ? (
            <View
              style={{
                width: FILTER_DOT,
                height: FILTER_DOT,
                borderRadius: FILTER_DOT / 2,
                backgroundColor: captionDot,
                marginRight: 6,
              }}
            />
          ) : null}
          <Text
            numberOfLines={1}
            style={[
              tailwind.style('text-[13px] font-inter-medium-20'),
              { color: INK_MUTED, letterSpacing: 0.1 },
            ]}>
            {caption}
          </Text>
        </View>
      ) : null}
      <AssigneeChips value={assignee} counts={counts} onChange={onAssignee} />
    </View>
  );
}

function renderConversation({ item }: { item: Conversation }) {
  return <ConversationRowContainer conversation={item} />;
}

const ChatsHomeScreen = () => {
  const insets = useSafeAreaInsets();
  const tabBarHeight = useTabBarHeight();
  const tap = useHaptic('selection');
  const dispatch = useAppDispatch();

  const [filtersOpen, setFiltersOpen] = useState(false);
  const [view, setView] = useState<InboxView>(DEFAULT_INBOX_VIEW);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const userId = useAppSelector(selectUserId);
  const accountId = useAppSelector(selectCurrentUserAccountId);
  const filters = useAppSelector(selectFilters);
  const inboxes = useAppSelector(selectAllInboxes);
  const accountLabels = useAppSelector(selectAllLabels);
  const channels = useMemo(() => channelsFromInboxes(inboxes), [inboxes]);
  const filterLabels = useMemo(() => labelsOnSidebar(accountLabels), [accountLabels]);
  const assignee = reduxToAssigneeFilter(filters.assignee_type);
  const isLoading = useAppSelector(selectConversationsLoading);
  const listMeta = useAppSelector(selectConversationsState).meta;
  const listQuery = useMemo(() => queryFromInboxView(view), [view]);

  const allConversations = useAppSelector(state =>
    getFilteredConversations(state, filters, userId),
  );

  const fetchConversations = useCallback(
    (page = 1) => {
      const payload: ConversationPayload = {
        status: filters.status,
        assigneeType: filters.assignee_type,
        page,
        sortBy: filters.sort_by,
        inboxId: listQuery.inboxId,
        labels: listQuery.labels,
        conversationType: listQuery.conversationType,
      };
      dispatch(conversationActions.fetchConversations(payload));
    },
    [dispatch, filters, listQuery],
  );

  const clearAndFetch = useCallback(async () => {
    await dispatch(clearAllConversations());
    await dispatch(clearAllContacts());
    await dispatch(clearAssignableAgents());
    fetchConversations(1);
  }, [dispatch, fetchConversations]);

  useEffect(() => {
    if (accountId) {
      void clearAndFetch();
    }
  }, [
    accountId,
    filters.assignee_type,
    filters.status,
    filters.sort_by,
    filters.inbox_id,
    clearAndFetch,
  ]);

  const rows = useMemo(() => {
    return allConversations.filter(conversation => conversationMatchesView(conversation, view));
  }, [allConversations, view]);

  const counts = useMemo(
    () => ({
      all: listMeta.allCount || rows.length,
      mine: listMeta.mineCount || 0,
      unassigned: listMeta.unassignedCount || 0,
    }),
    [listMeta.allCount, listMeta.mineCount, listMeta.unassignedCount, rows.length],
  );

  const filtersActive = !isDefaultView(view) || assignee !== 'all';
  const captionMeta = inboxViewCaption(view, channels, filterLabels);
  const caption = captionMeta?.title ? captionMeta.title : null;
  const showLoading = isLoading && rows.length === 0;

  const onAssignee = (next: AssigneeFilter) => {
    tap?.();
    dispatch(setFilters({ key: 'assignee_type', value: assigneeFilterToRedux(next) }));
  };

  const onRefresh = () => {
    setIsRefreshing(true);
    void clearAndFetch().finally(() => setIsRefreshing(false));
  };

  if (showLoading) {
    return (
      <View
        style={[
          tailwind.style('flex-1 items-center justify-center bg-white'),
          { paddingBottom: tabBarHeight },
        ]}>
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <View style={[tailwind.style('flex-1'), { backgroundColor: CANVAS, paddingTop: insets.top }]}>
      <View style={tailwind.style('flex-row items-center justify-between px-4 pt-1 pb-1')}>
        <View>
          <CircleAction
            label="Filtros"
            onPress={() => {
              tap?.();
              setFiltersOpen(true);
            }}>
            <MenuDotsGlyph color={INK} />
          </CircleAction>
          {filtersActive ? (
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                top: 2,
                right: 2,
                width: FILTER_DOT,
                height: FILTER_DOT,
                borderRadius: FILTER_DOT / 2,
                backgroundColor: FOREST,
                borderWidth: 1.5,
                borderColor: CANVAS,
              }}
            />
          ) : null}
        </View>
        <View style={tailwind.style('flex-row items-center')}>
          <CircleAction label="Câmera">
            <CameraGlyph color={INK} />
          </CircleAction>
          <View style={tailwind.style('w-2.5')} />
          <CircleAction label="Nova conversa" filled>
            <PlusGlyph color={INK} />
          </CircleAction>
        </View>
      </View>

      <FlashList
        data={rows}
        renderItem={renderConversation}
        keyExtractor={item => item.id}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} />}
        ListHeaderComponent={
          <ChatsListHeader
            caption={caption}
            captionDot={captionMeta?.dot ?? null}
            assignee={assignee}
            counts={counts}
            onAssignee={onAssignee}
          />
        }
        ListEmptyComponent={<EmptyConversations />}
        contentContainerStyle={{
          paddingBottom: tabBarHeight + 24,
        }}
      />

      <InboxSheet
        visible={filtersOpen}
        view={view}
        channels={channels}
        labels={filterLabels}
        onClose={() => setFiltersOpen(false)}
        onSelect={next => {
          tap?.();
          setView(next);
          setFiltersOpen(false);
        }}
      />
    </View>
  );
};

export default ChatsHomeScreen;
