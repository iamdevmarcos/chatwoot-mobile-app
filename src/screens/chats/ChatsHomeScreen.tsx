import React, { ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import {
  NavigationProp,
  ParamListBase,
  StackActions,
  useNavigation,
} from '@react-navigation/native';
import { FlashList } from '@shopify/flash-list';
import NetInfo from '@react-native-community/netinfo';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { tailwind } from '@/theme';
import { useAppDispatch, useAppSelector } from '@/hooks';
import { useHaptic, useTabBarHeight } from '@/utils';
import {
  selectAccounts,
  selectCurrentUserAccount,
  selectCurrentUserAccountId,
  selectUserId,
} from '@/store/auth/authSelectors';
import { conversationActions } from '@/store/conversation/conversationActions';
import {
  getFilteredConversations,
  selectConversationsLoading,
  selectConversationsState,
  selectIsAllConversationsFetched,
} from '@/store/conversation/conversationSelectors';
import {
  clearConversationList,
  showCachedConversations,
} from '@/store/conversation/conversationSlice';
import { getIsOnline, isDeviceOnline, subscribeNetwork } from '@/store/offline/networkReachability';
import {
  applyListFilters,
  defaultFilterState,
  selectFilters,
  setFilters,
} from '@/store/conversation/conversationFilterSlice';
import type { FilterState } from '@/store/conversation/conversationFilterSlice';
import { toggleSortDirection } from '@/store/conversation/conversationSort';
import type { ConversationPayload } from '@/store/conversation/conversationTypes';
import { selectAllInboxes } from '@/store/inbox/inboxSelectors';
import { selectAllLabels } from '@/store/label/labelSelectors';
import { clearAllContacts } from '@/store/contact/contactSlice';
import { clearAssignableAgents } from '@/store/assignable-agent/assignableAgentSlice';

import { AssigneeChips } from '@/screens/auth/login-preview/AssigneeChips';
import {
  NewConversationButton,
  NewConversationModal,
} from '@/screens/chats/new-conversation/NewConversationModal';
import { ConversationRowContainer } from '@/screens/chats/ConversationRowContainer';
import { ActiveFilterChips } from '@/screens/chats/ActiveFilterChips';
import { ConversationFiltersSheet } from '@/screens/chats/ConversationFiltersSheet';
import type { ListFilterDraft } from '@/screens/chats/ConversationFiltersSheet';
import {
  ConversationSearchField,
  ConversationSearchResults,
} from '@/screens/chats/ConversationListSearchPanel';
import { CONVERSATION_SEARCH_MIN_LENGTH } from '@/screens/chats/conversationListSearch';
import { useConversationListSearch } from '@/screens/chats/useConversationListSearch';
import { activeFilterChips, presentedFilterChips } from '@/screens/chats/conversationFilterModel';
import type { ActiveFilterChip } from '@/screens/chats/conversationFilterModel';
import { useChatsPalette } from '@/screens/chats/chatsPalette';
import { CaretBottomSmall, FilterIcon } from '@/svg-icons';
import { AccountMark } from '@/screens/settings/account-switcher/AccountMark';
import { AccountSwitcherSheet } from '@/screens/settings/account-switcher/AccountSwitcherSheet';
import { useAccountSessions } from '@/screens/settings/account-switcher/useAccountSessions';
import i18n from '@/i18n';
import { workspaceIsOpen } from '@/store/sessions/sessionRegistry';
import type { Account } from '@/types/Account';
import { switchAccount } from '@/utils/accountUtils';
import { showToast } from '@/utils/toastUtils';
import {
  AssigneeFilter,
  DEFAULT_INBOX_VIEW,
  InboxView,
} from '@/screens/auth/login-preview/inboxCatalog';
import {
  assigneeTabOrFallback,
  listRole,
  visibleAssigneeTabs,
} from '@/screens/chats/assigneeInboxTabs';
import {
  channelsFromInboxes,
  conversationMatchesView,
  labelsOnSidebar,
  queryFromInboxView,
} from '@/screens/chats/conversationListFilters';
import { LiquidGlass, liquidGlassEnabled } from '@/screens/auth/login-preview/LiquidGlass';
import { EmptyConversations } from '@/screens/auth/login-preview/EmptyConversations';
import type { Conversation } from '@/types';
import {
  CONVERSATION_PAGE_SKELETON_COUNT,
  ConversationListSkeleton,
  Icon,
  shouldShowConversationSkeleton,
} from '@/components-next';
import type { SheetRef } from '@/components-next/common/sheet/Sheet';
import ActionBottomSheet from '@/navigation/tabs/ActionBottomSheet';
import { ConversationContextMenuSheet } from '@/screens/conversations/components/conversation-context-menu';
import { selectSingleConversation } from '@/store/conversation/conversationSelectedSlice';

const ACTION_SIZE = 36;
const TITLE_GAP_TOP = 12;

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
  onPress,
  children,
}: {
  label: string;
  onPress?: () => void;
  children: ReactNode;
}) {
  const palette = useChatsPalette();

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
        backgroundColor: liquidGlassEnabled ? 'transparent' : palette.canvas,
        borderWidth: liquidGlassEnabled ? 0 : 1,
        borderColor: palette.line,
      }}>
      <LiquidGlass radius={ACTION_SIZE / 2} />
      {children}
    </Pressable>
  );
}

function ConversationHomeHeader({
  accountName,
  accountImage,
  accountExpired,
  onOpenAccounts,
  onRelogin,
  searchText,
  onSearchText,
  assignee,
  assigneeTabs,
  counts,
  onAssignee,
  filterChips,
  filtersRevealed,
  onOpenFilters,
  onRemoveChip,
  onToggleSort,
  onClearChips,
  onNewConversation,
}: {
  accountName: string;
  accountImage?: string;
  accountExpired: boolean;
  onOpenAccounts: () => void;
  onRelogin: () => void;
  searchText: string;
  onSearchText: (value: string) => void;
  assignee: AssigneeFilter;
  assigneeTabs: readonly AssigneeFilter[];
  counts: Record<AssigneeFilter, number>;
  onAssignee: (next: AssigneeFilter) => void;
  filterChips: ActiveFilterChip[];
  filtersRevealed: boolean;
  onOpenFilters: () => void;
  onRemoveChip: (id: ActiveFilterChip['id']) => void;
  onToggleSort: () => void;
  onClearChips: () => void;
  onNewConversation: () => void;
}) {
  const palette = useChatsPalette();

  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={i18n.t('SETTINGS.ACCOUNTS')}
        testID="account-switcher"
        onPress={onOpenAccounts}
        style={{
          alignSelf: 'flex-start',
          marginTop: 8,
          marginHorizontal: 16,
          flexDirection: 'row',
          alignItems: 'center',
          paddingVertical: 4,
          paddingRight: 6,
        }}>
        <AccountMark
          name={accountName}
          image={accountImage}
          expired={accountExpired}
          size={28}
          fill={palette.field}
          ink={palette.ink}
          ring={palette.canvas}
        />
        <Text
          numberOfLines={1}
          style={{
            marginLeft: 8,
            maxWidth: 220,
            color: palette.ink,
            fontSize: 15,
            fontFamily: 'Inter-500-24',
          }}>
          {accountName}
        </Text>
        <Icon
          icon={<CaretBottomSmall fill={palette.muted} />}
          size={10}
          style={{ marginLeft: 6 }}
        />
      </Pressable>
      {accountExpired ? (
        <Pressable
          accessibilityRole="button"
          testID="account-expired-banner"
          onPress={onRelogin}
          style={{
            marginTop: 8,
            marginHorizontal: 16,
            borderRadius: 12,
            backgroundColor: palette.isDark ? '#3A2E12' : '#FFF6E0',
            paddingHorizontal: 14,
            paddingVertical: 12,
            flexDirection: 'row',
            alignItems: 'center',
          }}>
          <Text style={{ flex: 1, color: palette.ink, fontSize: 14, fontFamily: 'Inter-420-20' }}>
            {i18n.t('SETTINGS.ACCOUNTS_BANNER')}
          </Text>
          <Text style={{ color: palette.ink, fontSize: 14, fontFamily: 'Inter-500-24' }}>
            {i18n.t('SETTINGS.ACCOUNTS_RELOGIN')}
          </Text>
        </Pressable>
      ) : null}
      <View
        style={{
          marginTop: TITLE_GAP_TOP,
          marginHorizontal: 16,
          flexDirection: 'row',
          alignItems: 'center',
        }}>
        <Text
          style={{
            flex: 1,
            color: palette.ink,
            fontSize: 34,
            lineHeight: 40,
            letterSpacing: -0.6,
            fontFamily: 'Inter-600-20',
          }}>
          Conversas
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <NewConversationButton onPress={onNewConversation} />
          <View style={{ marginLeft: 8 }}>
            <CircleAction label="Filtros" onPress={onOpenFilters}>
              <View style={{ width: 18, height: 18 }}>
                <FilterIcon stroke={palette.ink} />
              </View>
            </CircleAction>
            {filtersRevealed && filterChips.length > 0 ? (
              <View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  top: -4,
                  right: -4,
                  minWidth: 18,
                  height: 18,
                  paddingHorizontal: 4,
                  borderRadius: 9,
                  backgroundColor: palette.check,
                  borderWidth: 1.5,
                  borderColor: palette.canvas,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                <Text
                  style={{
                    color: palette.isDark ? '#0C0C0C' : '#FFFFFF',
                    fontSize: 10,
                    lineHeight: 12,
                    fontFamily: 'Inter-600-20',
                  }}>
                  {filterChips.length}
                </Text>
              </View>
            ) : null}
          </View>
        </View>
      </View>
      <ConversationSearchField value={searchText} onChangeText={onSearchText} />
      <View style={{ marginTop: 14, marginBottom: 4 }}>
        <AssigneeChips value={assignee} tabs={assigneeTabs} counts={counts} onChange={onAssignee} />
      </View>
      <ActiveFilterChips
        chips={filterChips}
        onRemove={onRemoveChip}
        onToggleSort={onToggleSort}
        onClear={onClearChips}
      />
    </View>
  );
}

const ChatsHomeScreen = () => {
  const palette = useChatsPalette();
  const insets = useSafeAreaInsets();
  const tabBarHeight = useTabBarHeight();
  const tap = useHaptic('selection');
  const dispatch = useAppDispatch();
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const accountSheetRef = useRef<SheetRef>(null);
  const { active, activeExpired } = useAccountSessions();
  const workspaces = useAppSelector(selectAccounts) ?? [];

  const openAccountScreen = useCallback(
    (screen: 'Accounts' | 'AddAccount', params?: { email: string }) => {
      accountSheetRef.current?.dismiss();
      navigation.navigate('Settings', { screen, params });
    },
    [navigation],
  );

  const [filtersOpen, setFiltersOpen] = useState(false);
  const [composeOpen, setComposeOpen] = useState(false);
  const [filtersRevealed, setFiltersRevealed] = useState(false);
  const [view, setView] = useState<InboxView>(DEFAULT_INBOX_VIEW);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [pageNumber, setPageNumber] = useState(1);
  const [isFlashListReady, setFlashListReady] = useState(false);
  const contextMenuSheetRef = useRef<SheetRef>(null);
  const [contextMenuConversationId, setContextMenuConversationId] = useState<number | null>(null);

  const openConversationContextMenu = useCallback((conversationId: number) => {
    setContextMenuConversationId(conversationId);
  }, []);

  useEffect(() => {
    if (contextMenuConversationId == null) {
      return;
    }
    const frame = requestAnimationFrame(() => {
      contextMenuSheetRef.current?.present();
    });
    return () => cancelAnimationFrame(frame);
  }, [contextMenuConversationId]);

  const renderConversation = useCallback(
    ({ item }: { item: Conversation }) => (
      <ConversationRowContainer
        conversation={item}
        onLongPress={() => {
          tap?.();
          dispatch(selectSingleConversation(item));
          openConversationContextMenu(item.id);
        }}
      />
    ),
    [dispatch, openConversationContextMenu, tap],
  );

  const userId = useAppSelector(selectUserId);
  const accountId = useAppSelector(selectCurrentUserAccountId);
  const account = useAppSelector(selectCurrentUserAccount);
  const accountFeatures = useAppSelector(state => state.account.features);
  const filters = useAppSelector(selectFilters);
  const inboxes = useAppSelector(selectAllInboxes);
  const accountLabels = useAppSelector(selectAllLabels);
  const channels = useMemo(() => channelsFromInboxes(inboxes), [inboxes]);
  const filterLabels = useMemo(() => labelsOnSidebar(accountLabels), [accountLabels]);
  const assigneeTabs = useMemo(
    () =>
      visibleAssigneeTabs({
        role: listRole(account),
        permissions: account?.permissions ?? [],
        features: accountFeatures,
      }),
    [account, accountFeatures],
  );
  const assignee = reduxToAssigneeFilter(filters.assignee_type);
  const isLoading = useAppSelector(selectConversationsLoading);
  const isAllConversationsFetched = useAppSelector(selectIsAllConversationsFetched);
  const listMeta = useAppSelector(selectConversationsState).meta;
  const listQuery = useMemo(() => queryFromInboxView(view), [view]);
  const listSearch = useConversationListSearch(listQuery.inboxId > 0 ? listQuery.inboxId : null);
  const searching = listSearch.text.trim().length >= CONVERSATION_SEARCH_MIN_LENGTH;

  const allConversations = useAppSelector(state =>
    getFilteredConversations(state, filters, userId),
  );

  const fetchConversations = useCallback(
    (page = 1) => {
      const payload: ConversationPayload = {
        status: filters.status as ConversationPayload['status'],
        assigneeType: filters.assignee_type as ConversationPayload['assigneeType'],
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
    const netState = await NetInfo.fetch();
    if (!isDeviceOnline(netState)) {
      dispatch(showCachedConversations());
      return;
    }
    setPageNumber(1);
    setFlashListReady(false);
    await dispatch(clearConversationList());
    await dispatch(clearAllContacts());
    await dispatch(clearAssignableAgents());
    fetchConversations(1);
  }, [dispatch, fetchConversations]);

  const loadNextPage = useCallback(() => {
    const shouldLoadMore =
      isFlashListReady && !isAllConversationsFetched && !isLoading && getIsOnline();
    if (!shouldLoadMore) {
      return;
    }
    const nextPage = pageNumber + 1;
    setPageNumber(nextPage);
    fetchConversations(nextPage);
  }, [fetchConversations, isAllConversationsFetched, isFlashListReady, isLoading, pageNumber]);

  const onScrollBeginDrag = useCallback(() => {
    if (!isFlashListReady) {
      setFlashListReady(true);
    }
  }, [isFlashListReady]);

  useEffect(() => {
    const next = assigneeTabOrFallback(assignee, assigneeTabs);
    if (next === assignee) return;
    dispatch(setFilters({ key: 'assignee_type', value: assigneeFilterToRedux(next) }));
  }, [assignee, assigneeTabs, dispatch]);

  useEffect(() => {
    if (accountId) {
      void clearAndFetch();
    }
  }, [
    accountId,
    userId,
    filters.assignee_type,
    filters.status,
    filters.sort_by,
    filters.inbox_id,
    listQuery.conversationType,
    listQuery.inboxId,
    listQuery.labels?.join('\0'),
    clearAndFetch,
  ]);

  useEffect(
    () =>
      subscribeNetwork(online => {
        if (online) void clearAndFetch();
      }),
    [clearAndFetch],
  );

  const rows = useMemo(() => {
    return allConversations.filter(conversation => conversationMatchesView(conversation, view));
  }, [allConversations, view]);

  const listFooter = useMemo(() => {
    if (isAllConversationsFetched || !isFlashListReady || rows.length === 0) {
      return null;
    }
    return <ConversationListSkeleton count={CONVERSATION_PAGE_SKELETON_COUNT} />;
  }, [isAllConversationsFetched, isFlashListReady, rows.length]);

  const counts = useMemo(
    () => ({
      all: listMeta.allCount || rows.length,
      mine: listMeta.mineCount || 0,
      unassigned: listMeta.unassignedCount || 0,
    }),
    [listMeta.allCount, listMeta.mineCount, listMeta.unassignedCount, rows.length],
  );

  const filterChips = useMemo(
    () =>
      presentedFilterChips(
        activeFilterChips({
          status: filters.status,
          sortBy: filters.sort_by,
          view,
          channels,
          labels: filterLabels,
        }),
        filtersRevealed,
      ),
    [channels, filterLabels, filters.sort_by, filters.status, filtersRevealed, view],
  );
  const showLoading = shouldShowConversationSkeleton(isLoading, rows.length);

  const onAssignee = useCallback(
    (next: AssigneeFilter) => {
      tap?.();
      dispatch(setFilters({ key: 'assignee_type', value: assigneeFilterToRedux(next) }));
    },
    [dispatch, tap],
  );

  const onRefresh = () => {
    setFlashListReady(false);
    setIsRefreshing(true);
    void clearAndFetch().finally(() => setIsRefreshing(false));
  };

  const onApplyFilters = useCallback(
    (next: ListFilterDraft) => {
      tap?.();
      dispatch(
        applyListFilters({
          status: next.status,
          sort_by: next.sortBy,
          inbox_id: next.view.kind === 'channel' ? next.view.id : '0',
        }),
      );
      setView(next.view);
      setFiltersRevealed(true);
      setFiltersOpen(false);
    },
    [dispatch, tap],
  );

  const onRemoveChip = useCallback(
    (id: ActiveFilterChip['id']) => {
      tap?.();
      if (id === 'status') {
        dispatch(applyListFilters({ status: 'all' }));
        return;
      }
      if (id === 'channel') {
        dispatch(applyListFilters({ inbox_id: '0' }));
      }
      setView(DEFAULT_INBOX_VIEW);
    },
    [dispatch, tap],
  );

  const onToggleSort = useCallback(() => {
    tap?.();
    dispatch(applyListFilters({ sort_by: toggleSortDirection(filters.sort_by) }));
  }, [dispatch, filters.sort_by, tap]);

  const onClearChips = useCallback(() => {
    tap?.();
    dispatch(
      applyListFilters({
        status: defaultFilterState.status,
        sort_by: defaultFilterState.sort_by,
        inbox_id: '0',
      }),
    );
    setView(DEFAULT_INBOX_VIEW);
    setFiltersRevealed(false);
  }, [dispatch, tap]);

  const accountName = account?.name || i18n.t('SETTINGS.ACCOUNTS');

  const onPickWorkspace = useCallback(
    (workspace: Account) => {
      if (!workspaceIsOpen(workspace)) {
        showToast({ message: i18n.t('SETTINGS.ACCOUNTS_WORKSPACE_SUSPENDED') });
        return;
      }
      if (Number(workspace.id) === Number(accountId) || switchAccount(dispatch, workspace.id)) {
        accountSheetRef.current?.dismiss();
      }
    },
    [accountId, dispatch],
  );

  const listHeader = useMemo(
    () => (
      <ConversationHomeHeader
        accountName={accountName}
        accountExpired={activeExpired}
        onOpenAccounts={() => accountSheetRef.current?.present()}
        onRelogin={() => {
          if (active?.user.email) {
            openAccountScreen('AddAccount', { email: active.user.email });
          }
        }}
        searchText={listSearch.text}
        onSearchText={listSearch.setText}
        assignee={assignee}
        assigneeTabs={assigneeTabs}
        counts={counts}
        onAssignee={onAssignee}
        filterChips={filterChips}
        filtersRevealed={filtersRevealed}
        onOpenFilters={() => {
          tap?.();
          setFiltersOpen(true);
        }}
        onRemoveChip={onRemoveChip}
        onToggleSort={onToggleSort}
        onClearChips={onClearChips}
        onNewConversation={() => {
          tap?.();
          setComposeOpen(true);
        }}
      />
    ),
    [
      assignee,
      assigneeTabs,
      counts,
      filterChips,
      filtersRevealed,
      listSearch.setText,
      listSearch.text,
      onAssignee,
      onClearChips,
      onRemoveChip,
      onToggleSort,
      tap,
      accountName,
      activeExpired,
      active,
      openAccountScreen,
    ],
  );

  return (
    <View
      style={[
        tailwind.style('flex-1'),
        { backgroundColor: palette.canvas, paddingTop: insets.top },
      ]}>
      <View style={[tailwind.style('flex-1'), { marginBottom: tabBarHeight }]}>
        {searching ? (
          <ScrollView
            style={tailwind.style('flex-1')}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            contentContainerStyle={{ flexGrow: 1, paddingBottom: 12 }}>
            {listHeader}
            <ConversationSearchResults
              text={listSearch.text}
              sections={listSearch.sections}
              isLoading={listSearch.isLoading}
              isCompleted={listSearch.isCompleted}
              globalFallback={listSearch.globalFallback}
            />
          </ScrollView>
        ) : (
          <FlashList
            data={rows}
            renderItem={renderConversation}
            keyExtractor={item => String(item.id)}
            ListHeaderComponent={listHeader}
            onScrollBeginDrag={onScrollBeginDrag}
            onEndReached={loadNextPage}
            onEndReachedThreshold={0.5}
            keyboardShouldPersistTaps="handled"
            refreshControl={
              <RefreshControl
                refreshing={isRefreshing}
                onRefresh={onRefresh}
                tintColor={palette.ink}
              />
            }
            ListEmptyComponent={showLoading ? <ConversationListSkeleton /> : <EmptyConversations />}
            ListFooterComponent={showLoading ? null : listFooter}
            contentContainerStyle={{
              flexGrow: 1,
              paddingBottom: 12,
            }}
          />
        )}
      </View>

      <AccountSwitcherSheet
        sheetRef={accountSheetRef}
        workspaces={workspaces}
        activeAccountId={accountId}
        onPick={onPickWorkspace}
        onManage={() => openAccountScreen('Accounts')}
      />
      <NewConversationModal
        visible={composeOpen}
        onClose={() => setComposeOpen(false)}
        onCreated={conversationId => {
          setComposeOpen(false);
          void clearAndFetch();
          navigation.dispatch(StackActions.push('ChatScreen', { conversationId }));
        }}
      />
      <ConversationFiltersSheet
        visible={filtersOpen}
        draft={{ status: filters.status, sortBy: filters.sort_by, view }}
        channels={channels}
        labels={filterLabels}
        onClose={() => setFiltersOpen(false)}
        onApply={onApplyFilters}
        onClear={onClearChips}
      />
      <ActionBottomSheet />
      <ConversationContextMenuSheet
        sheetRef={contextMenuSheetRef}
        conversationId={contextMenuConversationId}
        onDismiss={() => setContextMenuConversationId(null)}
      />
    </View>
  );
};

export default ChatsHomeScreen;
