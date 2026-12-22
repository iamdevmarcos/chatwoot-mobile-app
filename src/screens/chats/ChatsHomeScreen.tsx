import React, { ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  RefreshControl,
  Text,
  View,
} from 'react-native';
import {
  NavigationProp,
  ParamListBase,
  StackActions,
  useNavigation,
} from '@react-navigation/native';
import { FlashList, type FlashListRef } from '@shopify/flash-list';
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
import { MyDay } from '@/screens/my-day/MyDay';
import { MY_DAY_LIST_INSET } from '@/screens/my-day/components/MyDayButton';
import { ConversationRowContainer } from '@/screens/chats/ConversationRowContainer';
import { ConversationFiltersSheet } from '@/screens/chats/ConversationFiltersSheet';
import type { ListFilterDraft } from '@/screens/chats/ConversationFiltersSheet';
import {
  ConversationSearchField,
  ConversationSearchResults,
  SearchTabs,
} from '@/screens/chats/ConversationListSearchPanel';
import { CONVERSATION_SEARCH_MIN_LENGTH } from '@/screens/chats/conversationListSearch';
import type { SearchTab } from '@/screens/chats/searchResultModel';
import { useConversationListSearch } from '@/screens/chats/useConversationListSearch';
import { activeFilterCount } from '@/screens/chats/conversationFilterModel';
import { useChatsPalette } from '@/screens/chats/chatsPalette';
import { CaretBottomSmall, FilterIcon } from '@/svg-icons';
import { AccountMark } from '@/screens/settings/account-switcher/AccountMark';
import { ChatsScopeSheet } from '@/screens/chats/ChatsScopeSheet';
import { useAccountSessions } from '@/screens/settings/account-switcher/useAccountSessions';
import i18n from '@/i18n';
import { workspaceIsOpen } from '@/store/sessions/sessionRegistry';
import type { Account } from '@/types/Account';
import { switchAccount } from '@/utils/accountUtils';
import { showToast } from '@/utils/toastUtils';
import type { AssigneeFilter } from '@/screens/auth/login-preview/inboxCatalog';
import {
  assigneeTabOrFallback,
  listRole,
  visibleAssigneeTabs,
} from '@/screens/chats/assigneeInboxTabs';
import {
  channelsFromInboxes,
  type ConversationScope,
  conversationMatchesScope,
  EMPTY_SCOPE,
  labelsOnSidebar,
  queryFromScope,
  sameScope,
  scopeSummary,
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
const HEADER_GAP_TOP = 8;
const SWITCHER_MIN_HEIGHT = 44;
const SEARCH_END_THRESHOLD = 0.5;
const LIST_BOTTOM_GAP = 12;
const MY_DAY_COMPACT_OFFSET = 40;
const NO_ROWS: Conversation[] = [];

type AccountScope = { accountId: number | undefined; scope: ConversationScope };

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
  summary,
  canOpenScope,
  onOpenScope,
  onRelogin,
  searchText,
  onSearchText,
  searchTabs,
  assignee,
  assigneeTabs,
  counts,
  onAssignee,
  filterCount,
  onOpenFilters,
  onNewConversation,
}: {
  accountName: string;
  accountImage?: string;
  accountExpired: boolean;
  summary: string | null;
  canOpenScope: boolean;
  onOpenScope: () => void;
  onRelogin: () => void;
  searchText: string;
  onSearchText: (value: string) => void;
  searchTabs: React.ReactNode;
  assignee: AssigneeFilter;
  assigneeTabs: readonly AssigneeFilter[];
  counts: Record<AssigneeFilter, number>;
  onAssignee: (next: AssigneeFilter) => void;
  filterCount: number;
  onOpenFilters: () => void;
  onNewConversation: () => void;
}) {
  const palette = useChatsPalette();

  return (
    <View>
      <View
        style={{
          marginTop: HEADER_GAP_TOP,
          marginHorizontal: 16,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={summary ? `${accountName}, ${summary}` : accountName}
          disabled={!canOpenScope}
          testID="account-switcher"
          onPress={onOpenScope}
          style={{
            flexShrink: 1,
            minHeight: SWITCHER_MIN_HEIGHT,
            flexDirection: 'row',
            alignItems: 'center',
          }}>
          <AccountMark
            name={accountName}
            image={accountImage}
            expired={accountExpired}
            size={ACTION_SIZE}
            fill={palette.field}
            ink={palette.ink}
            ring={palette.canvas}
          />
          <View style={{ flexShrink: 1, marginLeft: 10 }}>
            <Text
              numberOfLines={1}
              style={{
                color: palette.ink,
                fontSize: summary ? 17 : 22,
                lineHeight: summary ? 22 : 28,
                letterSpacing: -0.3,
                fontFamily: 'Inter-600-20',
              }}>
              {accountName}
            </Text>
            {summary ? (
              <Text
                numberOfLines={1}
                testID="chats-scope-summary"
                style={{
                  color: palette.check,
                  fontSize: 13,
                  lineHeight: 18,
                  fontFamily: 'Inter-500-24',
                }}>
                {summary}
              </Text>
            ) : null}
          </View>
          {canOpenScope ? (
            <Icon
              icon={<CaretBottomSmall fill={palette.muted} />}
              size={12}
              style={{ marginLeft: 8 }}
            />
          ) : null}
        </Pressable>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <NewConversationButton onPress={onNewConversation} />
          <View style={{ marginLeft: 8 }}>
            <CircleAction label="Filtros" onPress={onOpenFilters}>
              <View style={{ width: 18, height: 18 }}>
                <FilterIcon stroke={palette.ink} />
              </View>
            </CircleAction>
            {filterCount > 0 ? (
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
                  {filterCount}
                </Text>
              </View>
            ) : null}
          </View>
        </View>
      </View>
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
      <ConversationSearchField value={searchText} onChangeText={onSearchText} />
      <View style={{ marginTop: 14, marginBottom: 4 }}>
        {searchTabs ?? (
          <AssigneeChips
            value={assignee}
            tabs={assigneeTabs}
            counts={counts}
            onChange={onAssignee}
          />
        )}
      </View>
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
  const listRef = useRef<FlashListRef<Conversation>>(null);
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
  const [accountScope, setAccountScope] = useState<AccountScope | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [pageNumber, setPageNumber] = useState(1);
  const [isFlashListReady, setFlashListReady] = useState(false);
  const [myDayShown, setMyDayShown] = useState(false);
  const [myDayCompact, setMyDayCompact] = useState(false);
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
  const scope =
    accountScope && accountScope.accountId === accountId ? accountScope.scope : EMPTY_SCOPE;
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
  const listQuery = useMemo(() => queryFromScope(scope), [scope]);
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

  const onListScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    setMyDayCompact(event.nativeEvent.contentOffset.y > MY_DAY_COMPACT_OFFSET);
  }, []);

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
    return allConversations.filter(conversation => conversationMatchesScope(conversation, scope));
  }, [allConversations, scope]);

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

  const filterCount = filtersRevealed
    ? activeFilterCount({ status: filters.status, unattended: scope.unattended })
    : 0;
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

  const applyScope = useCallback(
    (next: ConversationScope) => {
      if (sameScope(scope, next)) return;
      dispatch(applyListFilters({ inbox_id: next.channelId ?? '0' }));
      setAccountScope({ accountId, scope: next });
    },
    [accountId, dispatch, scope],
  );

  const onApplyFilters = useCallback(
    (next: ListFilterDraft) => {
      tap?.();
      dispatch(
        applyListFilters({
          status: next.status,
          sort_by: next.sortBy,
        }),
      );
      applyScope({ ...scope, unattended: next.unattended });
      setFiltersRevealed(true);
      setFiltersOpen(false);
    },
    [applyScope, dispatch, scope, tap],
  );

  const onClearFilters = useCallback(() => {
    tap?.();
    dispatch(
      applyListFilters({
        status: defaultFilterState.status,
        sort_by: defaultFilterState.sort_by,
      }),
    );
    applyScope({ ...scope, unattended: false });
    setFiltersRevealed(false);
    setFiltersOpen(false);
  }, [applyScope, dispatch, scope, tap]);

  const accountName = account?.name || i18n.t('SETTINGS.ACCOUNTS');
  const summary = scopeSummary(scope, channels);
  const canOpenScope = workspaces.length > 1 || channels.length > 1 || filterLabels.length > 0;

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

  const { setTab: setSearchTab, loadMore: loadMoreResults } = listSearch;
  const searchPageFailed = listSearch.tab !== 'all' && listSearch.sections[listSearch.tab].hasError;
  const openSearchTab = useCallback(
    (tab: SearchTab) => {
      setSearchTab(tab);
      listRef.current?.scrollToOffset({ offset: 0, animated: false });
    },
    [setSearchTab],
  );
  const onSearchScroll = useCallback(
    ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (searchPageFailed) return;
      const { contentOffset, contentSize, layoutMeasurement } = nativeEvent;
      const remaining = contentSize.height - contentOffset.y - layoutMeasurement.height;
      if (contentOffset.y > 0 && remaining < layoutMeasurement.height * SEARCH_END_THRESHOLD) {
        loadMoreResults();
      }
    },
    [loadMoreResults, searchPageFailed],
  );

  const listHeader = useMemo(
    () => (
      <ConversationHomeHeader
        accountName={accountName}
        accountExpired={activeExpired}
        summary={summary}
        canOpenScope={canOpenScope}
        onOpenScope={() => accountSheetRef.current?.present()}
        onRelogin={() => {
          if (active?.user.email) {
            openAccountScreen('AddAccount', { email: active.user.email });
          }
        }}
        searchText={listSearch.text}
        onSearchText={listSearch.setText}
        searchTabs={
          searching ? (
            <SearchTabs
              tab={listSearch.tab}
              sections={listSearch.sections}
              onChange={openSearchTab}
            />
          ) : null
        }
        assignee={assignee}
        assigneeTabs={assigneeTabs}
        counts={counts}
        onAssignee={onAssignee}
        filterCount={filterCount}
        onOpenFilters={() => {
          tap?.();
          setFiltersOpen(true);
        }}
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
      filterCount,
      listSearch.setText,
      listSearch.text,
      listSearch.tab,
      listSearch.sections,
      openSearchTab,
      searching,
      onAssignee,
      tap,
      accountName,
      summary,
      canOpenScope,
      activeExpired,
      active,
      openAccountScreen,
    ],
  );

  const idleState = showLoading ? <ConversationListSkeleton /> : <EmptyConversations />;
  const emptyState = searching ? (
    <ConversationSearchResults {...listSearch} onOpenTab={openSearchTab} />
  ) : (
    idleState
  );

  return (
    <View
      style={[
        tailwind.style('flex-1'),
        { backgroundColor: palette.canvas, paddingTop: insets.top },
      ]}>
      <View style={[tailwind.style('flex-1'), { marginBottom: tabBarHeight }]}>
        <FlashList
          ref={listRef}
          data={searching ? NO_ROWS : rows}
          renderItem={renderConversation}
          keyExtractor={item => String(item.id)}
          ListHeaderComponent={listHeader}
          onScrollBeginDrag={onScrollBeginDrag}
          onScroll={searching ? onSearchScroll : onListScroll}
          onEndReached={searching ? undefined : loadNextPage}
          onEndReachedThreshold={0.5}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          refreshControl={
            <RefreshControl
              enabled={!searching}
              refreshing={isRefreshing}
              onRefresh={onRefresh}
              tintColor={palette.ink}
            />
          }
          ListEmptyComponent={emptyState}
          ListFooterComponent={showLoading || searching ? null : listFooter}
          contentContainerStyle={{
            flexGrow: 1,
            paddingBottom: myDayShown ? MY_DAY_LIST_INSET : LIST_BOTTOM_GAP,
          }}
        />
        <MyDay hidden={searching} compact={myDayCompact} onShownChange={setMyDayShown} />
      </View>

      <ChatsScopeSheet
        sheetRef={accountSheetRef}
        accountName={accountName}
        workspaces={workspaces}
        activeAccountId={accountId}
        channels={channels}
        labels={filterLabels}
        scope={scope}
        onApply={applyScope}
        onPickAccount={onPickWorkspace}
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
        draft={{ status: filters.status, sortBy: filters.sort_by, unattended: scope.unattended }}
        onClose={() => setFiltersOpen(false)}
        onApply={onApplyFilters}
        onClear={onClearFilters}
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
