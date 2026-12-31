import { useTailwind } from '@/theme/useTailwind';
import { StackActions, useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { FlashList, type FlashListRef } from '@shopify/flash-list';
import Clipboard from '@react-native-clipboard/clipboard';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Keyboard, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Sheet, type SheetRef } from '@/components-next/common/sheet/Sheet';
import { selectCurrentUserAccount, selectUser } from '@/store/auth/authSelectors';
import { selectAllInboxes, selectInboxById } from '@/store/inbox/inboxSelectors';
import { useAppSelector } from '@/hooks';
import i18n from '@/i18n';
import type { CrmStackParamList } from '@/navigation/stack/CrmStack';
import { useChatsPalette } from '@/screens/chats/chatsPalette';
import { TourTarget, useTourChapter, useTourTarget } from '@/screens/guided-tour/GuidedTourContext';
import { isTourInbox, sampleBoard, sampleColumnPage } from '@/screens/guided-tour/tourSample';
import { subscribeKanbanRealtime } from '@/screens/chat-screen/side-panels/sidePanelEvents';
import { showToast } from '@/utils/toastUtils';
import { useHaptic, useTabBarHeight } from '@/utils';

import { ColumnTools } from './components/ColumnTools';
import { ConversationPeek } from './components/ConversationPeek';
import { OpportunityCard } from './components/OpportunityCard';
import { KanbanTop } from './components/KanbanTop';
import { ArchiveIcon, PlusIcon, SortIcon } from './components/crmIcons';
import {
  CRM_TONES,
  CrmMessage,
  OpportunityListSkeleton,
  ScalePressable,
  SheetRow,
  SheetTitle,
} from './components/crmUi';
import { KanbanFiltersSheet } from './components/KanbanFiltersSheet';
import { giaSettingsPayload, shiftListedCounts, shownColumnCount } from './kanbanColumn';
import { placeEnteredLead, planKanbanRealtime } from './kanbanRealtime';
import { columnsPendingCount, normalizeKanbanSearch, planKanbanSearch } from './kanbanSearch';
import {
  activeBoard,
  advancedFilterCount,
  emptyAdvancedFilters,
  hasCrmAdminAccess,
  isGiaColumn,
  primaryConversation,
  stageMoveOptions,
} from './crmModel';
import {
  archiveOpportunity,
  createKanbanColumn,
  deactivateKanbanColumn,
  deleteKanbanColumn,
  fetchColumnCounts,
  fetchColumnPage,
  fetchInboxBoards,
  fetchOpportunity,
  isCanceledRequest,
  fetchKanbanColumn,
  moveKanbanColumn,
  moveOpportunity,
  updateKanbanColumn,
} from './crmService';
import type {
  CrmOpportunity,
  KanbanAdvancedFilters,
  KanbanBoard,
  KanbanColumn,
  LeadRange,
  LeadSort,
} from './crmTypes';
import type { KanbanStage } from '@/screens/chat-screen/side-panels/sidePanelTypes';

type Props = NativeStackScreenProps<CrmStackParamList, 'Kanban'>;

type SheetMode = 'actions' | 'archive';
type ColumnMode = 'menu' | 'delete' | 'edit' | 'gia' | 'create';

const draftColumn = (): KanbanColumn => ({
  id: 0,
  name: '',
  color: '#1F93FF',
  position: 0,
  settings: { stageCategory: 'default' },
  sourceSettings: {},
  leadsCount: 0,
});

const SORTS: LeadSort[] = ['awaiting_reply', 'newest', 'oldest', 'value'];
const RANGES: LeadRange[] = ['all', 'today', 'week', 'month'];
const WAITING_TICK_MS = 60_000;
const SHEET_MAX_HEIGHT = 0.85;
const FAB_HEIGHT = 52;

const sortLabel = (sort: LeadSort) => i18n.t(`CRM.SORT_${sort.toUpperCase()}`);
const rangeLabel = (range: LeadRange) => i18n.t(`CRM.DATE_${range.toUpperCase()}`);

const moveHint = (kind: string, reason?: string) => {
  if (kind === 'same') return i18n.t('CRM.STAGE_CURRENT');
  if (reason === 'gia_locked') return i18n.t('CRM.MANAGER_ONLY');
  if (kind === 'sale') return i18n.t('CRM.NEEDS_SALE');
  if (kind === 'lost') return i18n.t('CRM.NEEDS_REASON');
  return undefined;
};

const KanbanScreen = ({ navigation, route }: Props) => {
  const { inboxId, inboxName, stageId, boardId: routeBoardId } = route.params;
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  const insets = useSafeAreaInsets();
  const tabBarHeight = useTabBarHeight();
  const haptic = useHaptic();
  const account = useAppSelector(selectCurrentUserAccount);
  const user = useAppSelector(selectUser);
  const isAdmin = hasCrmAdminAccess(account?.role, user?.type);
  const sampling = isTourInbox(inboxId);
  const inbox = useAppSelector(state => selectInboxById(state, inboxId));
  const inboxChoices = useAppSelector(selectAllInboxes)
    .filter(item => item.kanbanEnabled || item.id === inboxId)
    .map(item => ({ id: item.id, name: item.name, provider: item.provider ?? '' }));
  if (!inboxChoices.some(item => item.id === inboxId)) {
    inboxChoices.push({ id: inboxId, name: inboxName, provider: inbox?.provider ?? '' });
  }
  inboxChoices.sort((left, right) => left.name.localeCompare(right.name, 'pt-BR'));
  const listRef = useRef<FlashListRef<CrmOpportunity>>(null);
  const sortTarget = useTourTarget('kanban-sort');
  const [boards, setBoards] = useState<KanbanBoard[]>([]);
  const [boardId, setBoardId] = useState<number | null>(null);
  const [columnId, setColumnId] = useState<number | null>(stageId ?? null);
  const [search, setSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [appliedSearch, setAppliedSearch] = useState('');
  const [sort, setSort] = useState<LeadSort>('awaiting_reply');
  const [range, setRange] = useState<LeadRange>('all');
  const [advanced, setAdvanced] = useState<KanbanAdvancedFilters>(emptyAdvancedFilters);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [leads, setLeads] = useState<CrmOpportunity[]>([]);
  const [listedColumnId, setListedColumnId] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [now, setNow] = useState(() => new Date());
  const [actionLead, setActionLead] = useState<CrmOpportunity | null>(null);
  const [sheetMode, setSheetMode] = useState<SheetMode>('actions');
  const [counts, setCounts] = useState<Record<number, number>>({});
  const [focusTick, setFocusTick] = useState(0);
  const [menuColumnId, setMenuColumnId] = useState<number | null>(null);
  const [columnMode, setColumnMode] = useState<ColumnMode>('menu');
  const [columnDescription, setColumnDescription] = useState('');
  const [columnBusy, setColumnBusy] = useState(false);
  const [peek, setPeek] = useState<{ id: number; name: string } | null>(null);
  const request = useRef(0);
  const countToken = useRef(0);
  const listKey = useRef('');
  const listAbort = useRef<AbortController | null>(null);
  const countAbort = useRef<AbortController | null>(null);
  const activeColumnId = useRef<number | null>(null);
  const realtime = useRef({
    columnId: null as number | null,
    leads: [] as CrmOpportunity[],
    count: 0,
    counts: {} as Record<number, number>,
    sort: 'awaiting_reply' as LeadSort,
    filtered: false,
  });
  const actionsSheet = useRef<SheetRef>(null);
  const switchSheet = useRef<SheetRef>(null);
  const sortSheet = useRef<SheetRef>(null);
  const columnSheet = useRef<SheetRef>(null);

  const board = boards.find(item => item.id === boardId) ?? null;
  const column = board?.columns.find(item => item.id === columnId) ?? board?.columns[0] ?? null;
  const locale = i18n.locale.replace('_', '-');
  activeColumnId.current = column?.id ?? null;
  realtime.current = {
    columnId: column?.id ?? null,
    leads,
    count,
    counts,
    sort,
    filtered: appliedSearch.length > 0 || range !== 'all' || advancedFilterCount(advanced) > 0,
  };

  const nextListSignal = useCallback(() => {
    listAbort.current?.abort();
    const controller = new AbortController();
    listAbort.current = controller;
    return controller.signal;
  }, []);

  const nextCountSignal = useCallback(() => {
    countAbort.current?.abort();
    const controller = new AbortController();
    countAbort.current = controller;
    return controller.signal;
  }, []);

  const loadColumn = useCallback(
    async (
      target: KanbanBoard,
      targetColumn: KanbanColumn,
      nextPage: number,
      append: boolean,
      signal?: AbortSignal,
    ) => {
      const token = ++request.current;
      if (append) setLoadingMore(true);
      try {
        const result = sampling
          ? sampleColumnPage(isAdmin, new Date())
          : await fetchColumnPage(
              {
                boardId: target.id,
                columnId: targetColumn.id,
                page: nextPage,
                search: appliedSearch,
                sort,
                range,
                filters: advanced,
              },
              signal,
            );
        if (signal?.aborted || token !== request.current) return;
        setLeads(current =>
          append ? [...current, ...result.opportunities] : result.opportunities,
        );
        if (!append) setListedColumnId(targetColumn.id);
        setPage(result.page);
        setTotalPages(result.totalPages);
        setCount(result.count);
        setCounts(current => ({ ...current, [targetColumn.id]: result.count }));
        setError('');
      } catch (loadError) {
        if (isCanceledRequest(loadError) || signal?.aborted || token !== request.current) return;
        setError(loadError instanceof Error ? loadError.message : i18n.t('CRM.LOAD_ERROR'));
        if (!append) {
          setLeads([]);
          setListedColumnId(targetColumn.id);
        }
      } finally {
        if (!signal?.aborted && token === request.current) {
          setLoading(false);
          setLoadingMore(false);
          setRefreshing(false);
        }
      }
    },
    [advanced, appliedSearch, isAdmin, range, sampling, sort],
  );

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), WAITING_TICK_MS);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      setLoading(true);
      setLeads([]);
      setListedColumnId(null);
      setCount(0);
      try {
        const loaded = sampling ? [sampleBoard()] : await fetchInboxBoards(inboxId);
        if (cancelled) return;
        const picked = loaded.find(item => item.id === routeBoardId) ?? activeBoard(loaded);
        setBoards(loaded);
        setBoardId(picked?.id ?? null);
        setColumnId(
          picked?.columns.find(item => item.id === stageId)?.id ?? picked?.columns[0]?.id ?? null,
        );
        if (!picked?.columns.length) {
          setLeads([]);
          setLoading(false);
        }
      } catch (loadError) {
        if (cancelled) return;
        setError(loadError instanceof Error ? loadError.message : i18n.t('CRM.LOAD_ERROR'));
        setLoading(false);
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [attempt, inboxId, routeBoardId, sampling, stageId]);

  const refreshCounts = useCallback(
    async (target: KanbanBoard, signal?: AbortSignal, includeListed = false) => {
      if (sampling) return;
      const token = ++countToken.current;
      const listedId = activeColumnId.current;
      const ids = includeListed
        ? target.columns.map(item => item.id)
        : columnsPendingCount(
            target.columns.map(item => item.id),
            listedId,
          );
      if (!ids.length) return;
      try {
        const next = await fetchColumnCounts(
          ids,
          { boardId: target.id, search: appliedSearch, sort, range, filters: advanced },
          signal,
        );
        if (signal?.aborted || token !== countToken.current) return;
        setCounts(current => ({ ...current, ...next }));
        if (
          includeListed &&
          listedId != null &&
          next[listedId] != null &&
          activeColumnId.current === listedId
        ) {
          setCount(next[listedId]);
        }
      } catch (countError) {
        if (isCanceledRequest(countError) || signal?.aborted) return;
      }
    },
    [advanced, appliedSearch, range, sampling, sort],
  );

  const reloadBoards = useCallback(
    async (preferColumnId?: number) => {
      const loaded = await fetchInboxBoards(inboxId);
      setBoards(loaded);
      setBoardId(currentBoardId => {
        const picked =
          loaded.find(item => item.id === currentBoardId) ??
          loaded.find(item => item.id === routeBoardId) ??
          activeBoard(loaded);
        setColumnId(currentColumnId => {
          const wanted = preferColumnId ?? currentColumnId;
          return picked?.columns.some(item => item.id === wanted)
            ? wanted
            : (picked?.columns[0]?.id ?? null);
        });
        if (!picked?.columns.length) {
          setLeads([]);
          setLoading(false);
        }
        return picked?.id ?? null;
      });
    },
    [inboxId, routeBoardId],
  );

  useFocusEffect(
    useCallback(() => {
      setFocusTick(tick => tick + 1);
    }, []),
  );

  useEffect(() => {
    if (!board || !column) return undefined;
    const key = `${column.id}|${appliedSearch}|${sort}|${range}|${JSON.stringify(advanced)}`;
    if (listKey.current !== key) {
      listKey.current = key;
      setLoading(true);
    }
    const signal = nextListSignal();
    void loadColumn(board, column, 1, false, signal);
    return () => {
      listAbort.current?.abort();
    };
  }, [advanced, appliedSearch, board, column, focusTick, loadColumn, nextListSignal, range, sort]);

  useEffect(() => {
    if (!board) return undefined;
    const signal = nextCountSignal();
    void refreshCounts(board, signal);
    return () => {
      countAbort.current?.abort();
    };
  }, [advanced, appliedSearch, board, focusTick, nextCountSignal, range, refreshCounts, sort]);

  useEffect(() => {
    if (!board || sampling) return undefined;
    return subscribeKanbanRealtime(event => {
      const current = realtime.current;
      if (current.columnId == null) return;
      const plan = planKanbanRealtime(
        {
          columnId: current.columnId,
          leads: current.leads,
          count: current.count,
          counts: current.counts,
        },
        event,
      );
      if (plan.type === 'patch') {
        realtime.current = { ...realtime.current, leads: plan.leads };
        setLeads(plan.leads);
        return;
      }
      if (plan.type === 'remove') {
        realtime.current = {
          ...realtime.current,
          leads: plan.leads,
          count: plan.count,
          counts: plan.counts,
        };
        setLeads(plan.leads);
        setCount(plan.count);
        setCounts(plan.counts);
        void refreshCounts(board, nextCountSignal(), true);
        return;
      }
      if (plan.type === 'recount') {
        void refreshCounts(board, nextCountSignal(), true);
        return;
      }
      if (plan.type !== 'enter') return;
      const columnId = current.columnId;
      void fetchOpportunity(plan.opportunityId)
        .then(opportunity => {
          const latest = realtime.current;
          if (
            latest.columnId !== columnId ||
            opportunity.stage.id !== columnId ||
            latest.filtered
          ) {
            void refreshCounts(board, nextCountSignal(), true);
            return;
          }
          const placed = placeEnteredLead(latest.leads, opportunity, latest.sort);
          const nextCount = placed.added ? latest.count + 1 : latest.count;
          const nextCounts = placed.added
            ? { ...latest.counts, [columnId]: (latest.counts[columnId] ?? 0) + 1 }
            : latest.counts;
          realtime.current = {
            ...latest,
            leads: placed.leads,
            count: nextCount,
            counts: nextCounts,
          };
          setLeads(placed.leads);
          if (placed.added) {
            setCount(nextCount);
            setCounts(nextCounts);
          }
          void refreshCounts(board, nextCountSignal(), true);
        })
        .catch(error => {
          if (isCanceledRequest(error)) return;
        });
    });
  }, [board, nextCountSignal, refreshCounts, sampling]);

  useEffect(() => {
    const plan = planKanbanSearch(search, appliedSearch);
    if (!plan.apply) return undefined;
    const timer = setTimeout(() => setAppliedSearch(plan.term), plan.delay);
    return () => clearTimeout(timer);
  }, [appliedSearch, search]);

  const openLead = (lead: CrmOpportunity, targetStageId?: number) => {
    navigation.navigate('Opportunity', { opportunityId: lead.id, targetStageId });
  };

  const openConversation = (displayId: number) => {
    navigation.dispatch(StackActions.push('ChatScreen', { conversationId: displayId }));
  };

  const openPeek = (lead: CrmOpportunity) => {
    const current = primaryConversation(lead);
    if (!current?.displayId) return;
    setPeek({ id: current.displayId, name: lead.name || i18n.t('CRM.NO_NAME') });
  };

  const showActions = (lead: CrmOpportunity) => {
    haptic?.();
    setActionLead(lead);
    setSheetMode('actions');
    actionsSheet.current?.present();
  };

  const closeActions = () => actionsSheet.current?.dismiss();

  const listedCounts = (current: Record<number, number>, target = board) => {
    const next = { ...current };
    target?.columns.forEach(item => {
      if (next[item.id] === undefined) next[item.id] = item.leadsCount;
    });
    return next;
  };

  const removeLocally = (lead: CrmOpportunity, target?: KanbanStage) => {
    countToken.current += 1;
    setLeads(current => current.filter(item => item.id !== lead.id));
    setCount(current => Math.max(0, current - 1));
    setCounts(current => shiftListedCounts(listedCounts(current), lead.stage.id, target?.id));
  };

  const restoreSnapshot = (snapshot: {
    leads: CrmOpportunity[];
    counts: Record<number, number>;
    count: number;
  }) => {
    setLeads(snapshot.leads);
    setCounts(snapshot.counts);
    setCount(snapshot.count);
  };

  const moveTo = async (lead: CrmOpportunity, target: KanbanStage, kind: string) => {
    closeActions();
    if (kind === 'sale' || kind === 'lost') {
      openLead(lead, target.id);
      return;
    }
    const snapshot = { leads, counts, count };
    removeLocally(lead, target);
    haptic?.();
    try {
      await moveOpportunity(lead.id, target.id);
      showToast({ message: i18n.t('CRM.MOVED', { stage: target.name }) });
    } catch (moveError) {
      restoreSnapshot(snapshot);
      showToast({
        message: moveError instanceof Error ? moveError.message : i18n.t('CRM.MOVE_ERROR'),
      });
    }
  };

  const archive = async (lead: CrmOpportunity) => {
    closeActions();
    const snapshot = { leads, counts, count };
    removeLocally(lead);
    try {
      await archiveOpportunity(lead.id);
      showToast({ message: i18n.t('CRM.ARCHIVED_DONE') });
    } catch (archiveError) {
      restoreSnapshot(snapshot);
      showToast({
        message: archiveError instanceof Error ? archiveError.message : i18n.t('CRM.MOVE_ERROR'),
      });
    }
  };

  const runColumnChange = async (task: () => Promise<number | null | void>, success: string) => {
    if (!board || columnBusy) return;
    setColumnBusy(true);
    try {
      const createdId = await task();
      columnSheet.current?.dismiss();
      showToast({ message: success });
      await reloadBoards(typeof createdId === 'number' ? createdId : undefined);
    } catch (changeError) {
      showToast({
        message: changeError instanceof Error ? changeError.message : i18n.t('CRM.COLUMN_ERROR'),
      });
    } finally {
      setColumnBusy(false);
    }
  };

  const openColumnMenu = (item: KanbanColumn) => {
    haptic?.();
    setMenuColumnId(item.id);
    setColumnMode('menu');
    setColumnDescription('');
    columnSheet.current?.present();
  };

  const selectColumn = (nextId: number) => {
    if (!board?.columns.some(item => item.id === nextId) || nextId === column?.id) return;
    haptic?.();
    setColumnId(nextId);
  };

  const openCreateColumn = () => {
    if (!board) return;
    haptic?.();
    setMenuColumnId(null);
    setColumnMode('create');
    columnSheet.current?.present();
  };

  const conversation = actionLead ? primaryConversation(actionLead) : undefined;
  const menuColumn = board?.columns.find(item => item.id === menuColumnId) ?? null;

  useEffect(() => {
    if (columnMode !== 'edit' || !board || !menuColumnId) return;
    let cancelled = false;
    void fetchKanbanColumn(board.id, menuColumnId)
      .then(detail => {
        if (cancelled) return;
        setColumnDescription(detail.description);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [board, columnMode, menuColumnId]);
  const moveOptions = actionLead && board ? stageMoveOptions(actionLead, board, isAdmin) : [];
  const saleLocked = moveOptions.some(option => option.decision.reason === 'sale_locked');
  const emptyTitle = isAdmin ? i18n.t('CRM.COLUMN_EMPTY') : i18n.t('CRM.COLUMN_EMPTY_MINE');

  const filterCount = advancedFilterCount(advanced);
  const filterLabel = filterCount
    ? i18n.t('CRM.FILTERS_BUTTON', { count: filterCount })
    : i18n.t('CRM.FILTERS');

  const canSwitch = sampling || inboxChoices.length > 1 || boards.length > 1;

  useTourChapter('kanban', {
    ready: !loading && (Boolean(error) || listedColumnId === (column?.id ?? null)),
    scrollTo: offset => listRef.current?.scrollToOffset({ offset, animated: false }),
  });

  const toggleSearch = () => {
    haptic?.();
    if (searchOpen) {
      Keyboard.dismiss();
      setSearchOpen(false);
      setSearch('');
      return;
    }
    setSearchOpen(true);
  };

  const commitSearch = () => {
    const term = normalizeKanbanSearch(search);
    setSearch(term);
    setAppliedSearch(term);
  };

  const header = (
    <KanbanTop
      title={boards.length > 1 && board ? board.name : inboxName}
      canSwitch={canSwitch}
      onSwitch={() => {
        haptic?.();
        switchSheet.current?.present();
      }}
      onBack={() => navigation.goBack()}
      filterLabel={filterLabel}
      filtersActive={filterCount > 0}
      onFilters={() => {
        haptic?.();
        setFiltersOpen(true);
      }}
      searchOpen={searchOpen}
      search={search}
      onToggleSearch={toggleSearch}
      onSearchChange={setSearch}
      onClearSearch={() => setSearch('')}
      onSubmitSearch={commitSearch}
      stages={(board?.columns ?? []).map(item => ({
        id: item.id,
        name: item.name,
        color: item.color,
        gia: isGiaColumn(item) === true,
        count: shownColumnCount(counts, item),
      }))}
      activeStageId={column?.id ?? null}
      onSelectStage={selectColumn}
      onStageMenu={
        isAdmin
          ? id => {
              const item = board?.columns.find(columnItem => columnItem.id === id);
              if (item) openColumnMenu(item);
            }
          : undefined
      }
      onAddStage={isAdmin && board ? openCreateColumn : undefined}>
      {board ? (
        <View style={tailwind.style('flex-row items-center px-4 mt-3 mb-2')}>
          <Text
            numberOfLines={1}
            style={[
              tailwind.style('flex-1 text-xs font-inter-medium-24'),
              { color: palette.muted },
            ]}>
            {i18n.t('CRM.LEADS_COUNT', { count })}
          </Text>
          <Pressable
            {...sortTarget}
            testID="crm-sort"
            accessibilityRole="button"
            accessibilityLabel={i18n.t('CRM.SORT_TITLE')}
            hitSlop={8}
            onPress={() => {
              haptic?.();
              sortSheet.current?.present();
            }}
            style={tailwind.style('flex-row items-center h-8')}>
            <SortIcon color={palette.muted} size={16} />
            <Text
              style={[
                tailwind.style('text-xs font-inter-medium-24 ml-1'),
                { color: palette.muted },
              ]}>
              {range === 'all' ? sortLabel(sort) : `${sortLabel(sort)} · ${rangeLabel(range)}`}
            </Text>
          </Pressable>
        </View>
      ) : null}
    </KanbanTop>
  );

  return (
    <View style={[tailwind.style('flex-1'), { backgroundColor: palette.canvas }]}>
      <FlashList
        ref={listRef}
        key={`${column?.id ?? 'none'}-${listedColumnId ?? 'loading'}`}
        extraData={`${column?.id ?? 0}:${listedColumnId ?? ''}:${leads.length}:${loading}`}
        data={listedColumnId === column?.id ? leads : []}
        keyExtractor={item => String(item.id)}
        ListHeaderComponent={header}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            tintColor={palette.ink}
            onRefresh={() => {
              if (!board || !column) return;
              setRefreshing(true);
              void loadColumn(board, column, 1, false, nextListSignal());
              void refreshCounts(board, nextCountSignal());
            }}
          />
        }
        contentContainerStyle={{
          paddingTop: insets.top,
          paddingBottom: tabBarHeight + FAB_HEIGHT + 32,
        }}
        ListEmptyComponent={
          loading || listedColumnId !== column?.id ? (
            <OpportunityListSkeleton />
          ) : error ? (
            <CrmMessage
              title={error}
              action={i18n.t('CRM.RETRY')}
              onAction={() => setAttempt(current => current + 1)}
            />
          ) : (
            <CrmMessage
              title={board ? emptyTitle : i18n.t('CRM.BOARDS_EMPTY')}
              body={board ? i18n.t('CRM.COLUMN_EMPTY_BODY') : undefined}
            />
          )
        }
        renderItem={({ item, index }) => (
          <TourTarget id={index === 0 ? 'kanban-card' : null}>
            <OpportunityCard
              opportunity={item}
              now={now}
              locale={locale}
              isAdmin={isAdmin}
              onPress={() => openLead(item)}
              onActions={() => showActions(item)}
              onPeek={() => openPeek(item)}
            />
          </TourTarget>
        )}
        onEndReached={() => {
          if (!board || !column || loadingMore || page >= totalPages) return;
          void loadColumn(board, column, page + 1, true, nextListSignal());
        }}
        onEndReachedThreshold={0.4}
      />

      {column && board ? (
        <TourTarget
          id="kanban-create"
          style={[tailwind.style('absolute right-4'), { bottom: tabBarHeight + 16 }]}>
          <ScalePressable
            testID="crm-create"
            accessibilityRole="button"
            accessibilityLabel={i18n.t('CRM.CREATE')}
            onPress={() => {
              haptic?.();
              navigation.navigate('CreateOpportunity', {
                boardId: board.id,
                columnId: column.id,
                inboxId,
                inboxName,
              });
            }}
            style={[
              tailwind.style('px-5 rounded-full flex-row items-center'),
              { backgroundColor: CRM_TONES.neon, height: FAB_HEIGHT },
            ]}>
            <PlusIcon color={CRM_TONES.neonInk} size={18} />
            <Text
              style={[
                tailwind.style('text-base font-inter-semibold-20 ml-1.5'),
                { color: CRM_TONES.neonInk },
              ]}>
              {i18n.t('CRM.CREATE')}
            </Text>
          </ScalePressable>
        </TourTarget>
      ) : null}

      <Sheet ref={actionsSheet} maxHeight={SHEET_MAX_HEIGHT} onDismiss={() => setActionLead(null)}>
        {actionLead && sheetMode === 'actions' ? (
          <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={tailwind.style('pb-8')}>
            <SheetTitle
              title={actionLead.name || i18n.t('CRM.NO_NAME')}
              body={actionLead.title || i18n.t('CRM.NO_TITLE')}
            />
            {saleLocked ? (
              <Text
                style={[
                  tailwind.style('mx-5 mb-2 rounded-xl px-3 py-2 text-sm font-inter-normal-20'),
                  { color: palette.muted, backgroundColor: palette.mist },
                ]}>
                {i18n.t('CRM.MOVE_BLOCKED_SALE')}
              </Text>
            ) : null}
            <SheetRow
              testID="crm-action-open"
              label={i18n.t('CRM.OPEN_OPPORTUNITY')}
              onPress={() => {
                closeActions();
                openLead(actionLead);
              }}
            />
            {conversation?.displayId ? (
              <SheetRow
                testID="crm-action-peek"
                label={i18n.t('CRM.PEEK')}
                onPress={() => {
                  closeActions();
                  openPeek(actionLead);
                }}
              />
            ) : null}
            {conversation?.displayId ? (
              <SheetRow
                testID="crm-action-conversation"
                label={i18n.t('CRM.CONVERSATION')}
                hint={`#${conversation.displayId}`}
                onPress={() => {
                  closeActions();
                  openConversation(conversation.displayId);
                }}
              />
            ) : null}
            <Text
              style={[
                tailwind.style('px-5 pt-4 pb-1 text-xs font-inter-semibold-20 uppercase'),
                { color: palette.subtle },
              ]}>
              {i18n.t('CRM.MOVE_TO')}
            </Text>
            {moveOptions.map(option => (
              <SheetRow
                key={option.column.id}
                testID="crm-action-move"
                label={option.column.name}
                dot={option.column.color}
                hint={moveHint(option.decision.kind, option.decision.reason)}
                selected={option.decision.kind === 'same'}
                locked={option.decision.kind === 'blocked'}
                onPress={() => {
                  if (option.decision.kind === 'same') return;
                  void moveTo(actionLead, option.stage, option.decision.kind);
                }}
              />
            ))}
            <View
              style={[tailwind.style('h-px mx-5 my-2'), { backgroundColor: palette.hairline }]}
            />
            <SheetRow
              testID="crm-action-archive"
              label={i18n.t('CRM.ARCHIVE')}
              destructive
              icon={<ArchiveIcon color={CRM_TONES.error} size={18} />}
              onPress={() => setSheetMode('archive')}
            />
          </ScrollView>
        ) : null}
        {actionLead && sheetMode === 'archive' ? (
          <View style={tailwind.style('pb-8')}>
            <SheetTitle
              title={i18n.t('CRM.ARCHIVE_TITLE', {
                name: actionLead.name || i18n.t('CRM.NO_NAME'),
              })}
              body={i18n.t('CRM.ARCHIVE_CONFIRM')}
            />
            <View style={tailwind.style('flex-row px-5 mt-2')}>
              <ScalePressable
                accessibilityRole="button"
                onPress={() => setSheetMode('actions')}
                style={[
                  tailwind.style('flex-1 h-12 rounded-xl items-center justify-center mr-2'),
                  { backgroundColor: palette.mist },
                ]}>
                <Text
                  style={[
                    tailwind.style('text-base font-inter-medium-24'),
                    { color: palette.ink },
                  ]}>
                  {i18n.t('CRM.CANCEL')}
                </Text>
              </ScalePressable>
              <ScalePressable
                testID="crm-archive-confirm"
                accessibilityRole="button"
                onPress={() => void archive(actionLead)}
                style={[
                  tailwind.style('flex-1 h-12 rounded-xl items-center justify-center'),
                  { backgroundColor: CRM_TONES.error },
                ]}>
                <Text
                  style={[tailwind.style('text-base font-inter-medium-24'), { color: '#FFFFFF' }]}>
                  {i18n.t('CRM.ARCHIVE')}
                </Text>
              </ScalePressable>
            </View>
          </View>
        ) : null}
      </Sheet>

      <Sheet ref={switchSheet} maxHeight={SHEET_MAX_HEIGHT}>
        <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={tailwind.style('pb-8')}>
          <SheetTitle
            title={
              inboxChoices.length > 1 ? i18n.t('CRM.SWITCH_KANBAN') : i18n.t('CRM.SWITCH_BOARD')
            }
          />
          {inboxChoices.length > 1
            ? inboxChoices.map(item => (
                <SheetRow
                  key={`inbox-${item.id}`}
                  testID="crm-kanban-option"
                  label={item.name}
                  selected={item.id === inboxId}
                  onPress={() => {
                    switchSheet.current?.dismiss();
                    if (item.id === inboxId) return;
                    haptic?.();
                    navigation.setParams({
                      inboxId: item.id,
                      inboxName: item.name,
                      boardId: undefined,
                      stageId: undefined,
                    });
                  }}
                />
              ))
            : null}
          {boards.length > 1 ? (
            <>
              {inboxChoices.length > 1 ? (
                <Text
                  style={[
                    tailwind.style('px-5 pt-4 pb-1 text-xs font-inter-semibold-20 uppercase'),
                    { color: palette.subtle },
                  ]}>
                  {i18n.t('CRM.SWITCH_BOARD')}
                </Text>
              ) : null}
              {boards.map(item => (
                <SheetRow
                  key={`board-${item.id}`}
                  label={item.name}
                  selected={item.id === board?.id}
                  onPress={() => {
                    switchSheet.current?.dismiss();
                    if (item.id === board?.id) return;
                    setBoardId(item.id);
                    setColumnId(item.columns[0]?.id ?? null);
                  }}
                />
              ))}
            </>
          ) : null}
        </ScrollView>
      </Sheet>

      <Sheet ref={sortSheet} maxHeight={SHEET_MAX_HEIGHT}>
        <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={tailwind.style('pb-8')}>
          <SheetTitle title={i18n.t('CRM.SORT_TITLE')} />
          {SORTS.map(item => (
            <SheetRow
              key={item}
              label={sortLabel(item)}
              selected={item === sort}
              onPress={() => {
                sortSheet.current?.dismiss();
                setSort(item);
              }}
            />
          ))}
          <Text
            style={[
              tailwind.style('px-5 pt-4 pb-1 text-xs font-inter-semibold-20 uppercase'),
              { color: palette.subtle },
            ]}>
            {i18n.t('CRM.FILTER_WINDOW')}
          </Text>
          {RANGES.map(item => (
            <SheetRow
              key={item}
              label={rangeLabel(item)}
              selected={item === range}
              onPress={() => {
                sortSheet.current?.dismiss();
                setRange(item);
              }}
            />
          ))}
        </ScrollView>
      </Sheet>

      <Sheet ref={columnSheet} maxHeight={SHEET_MAX_HEIGHT} onDismiss={() => setColumnMode('menu')}>
        {board && (columnMode === 'create' || menuColumn) ? (
          <ColumnTools
            column={columnMode === 'create' ? draftColumn() : menuColumn}
            columnIds={board.columns.map(item => item.id)}
            mode={columnMode}
            description={columnDescription}
            isCloud={inbox?.provider === 'whatsapp_cloud'}
            templates={inbox?.messageTemplates ?? []}
            restrictProducts={board.restrictProducts === true}
            busy={columnBusy}
            onEdit={() => setColumnMode('edit')}
            onGia={() => setColumnMode('gia')}
            onDeleteAsk={() => setColumnMode('delete')}
            onBack={() => setColumnMode('menu')}
            onCopy={() => {
              if (!menuColumn) return;
              Clipboard.setString(String(menuColumn.id));
              columnSheet.current?.dismiss();
              showToast({ message: i18n.t('CRM.STAGE_ID_COPIED') });
            }}
            onMove={direction => {
              if (!menuColumn) return;
              void runColumnChange(
                () => moveKanbanColumn(board.id, menuColumn.id, direction),
                i18n.t('CRM.COLUMN_MOVED'),
              );
            }}
            onDeactivate={() => {
              if (!menuColumn) return;
              void runColumnChange(
                () => deactivateKanbanColumn(board.id, menuColumn.id),
                i18n.t('CRM.COLUMN_DEACTIVATED'),
              );
            }}
            onDelete={() => {
              if (!menuColumn) return;
              void runColumnChange(
                () => deleteKanbanColumn(board.id, menuColumn.id),
                i18n.t('CRM.COLUMN_DELETED'),
              );
            }}
            onSave={payload => {
              if (columnMode === 'create') {
                const position =
                  board.columns.reduce((max, item) => Math.max(max, item.position), -1) + 1;
                void runColumnChange(
                  () => createKanbanColumn(board.id, { ...payload, position }),
                  i18n.t('CRM.COLUMN_CREATED'),
                );
                return;
              }
              if (!menuColumn) return;
              void runColumnChange(
                () => updateKanbanColumn(board.id, menuColumn.id, payload),
                i18n.t('CRM.COLUMN_UPDATED'),
              );
            }}
            onSaveGia={draft => {
              if (!menuColumn) return;
              void runColumnChange(
                () =>
                  updateKanbanColumn(board.id, menuColumn.id, {
                    settings: giaSettingsPayload(menuColumn.sourceSettings, draft),
                  }),
                i18n.t('CRM.COLUMN_UPDATED'),
              );
            }}
          />
        ) : null}
      </Sheet>

      <KanbanFiltersSheet
        visible={filtersOpen}
        inboxId={inboxId}
        value={advanced}
        onClose={() => setFiltersOpen(false)}
        onApply={next => {
          setAdvanced(next);
          setFiltersOpen(false);
        }}
      />

      <ConversationPeek
        conversationId={peek?.id ?? null}
        name={peek?.name ?? ''}
        visible={peek !== null}
        onClose={() => setPeek(null)}
        onOpen={() => {
          const current = peek;
          setPeek(null);
          if (current) openConversation(current.id);
        }}
      />
    </View>
  );
};

export default KanbanScreen;
