import { useTailwind } from '@/theme/useTailwind';
import { StackActions } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { FlashList } from '@shopify/flash-list';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Sheet, type SheetRef } from '@/components-next/common/sheet/Sheet';
import { selectCurrentUserAccount, selectUser } from '@/store/auth/authSelectors';
import { useAppSelector } from '@/hooks';
import i18n from '@/i18n';
import type { CrmStackParamList } from '@/navigation/stack/CrmStack';
import { PageHeader } from '@/navigation/split/PageHeader';
import { useChatsPalette } from '@/screens/chats/chatsPalette';
import { subscribeCommercialUpdated } from '@/screens/chat-screen/side-panels/sidePanelEvents';
import { showToast } from '@/utils/toastUtils';
import { useHaptic, useTabBarHeight } from '@/utils';

import { OpportunityCard } from './components/OpportunityCard';
import {
  ArchiveIcon,
  ChevronDownIcon,
  PlusIcon,
  SearchIcon,
  SortIcon,
  SparkIcon,
} from './components/crmIcons';
import {
  CRM_TONES,
  CrmMessage,
  OpportunityListSkeleton,
  ScalePressable,
  SheetRow,
  SheetTitle,
} from './components/crmUi';
import {
  activeBoard,
  columnCount,
  formatMoney,
  hasCrmAdminAccess,
  isGiaColumn,
  leadsValue,
  primaryConversation,
  shiftColumnCounts,
  stageMoveOptions,
} from './crmModel';
import {
  archiveOpportunity,
  fetchColumnPage,
  fetchInboxBoards,
  moveOpportunity,
} from './crmService';
import type { CrmOpportunity, KanbanBoard, KanbanColumn, LeadRange, LeadSort } from './crmTypes';
import type { KanbanStage } from '@/screens/chat-screen/side-panels/sidePanelTypes';

type Props = NativeStackScreenProps<CrmStackParamList, 'Kanban'>;

type SheetMode = 'actions' | 'archive';

const SORTS: LeadSort[] = ['awaiting_reply', 'newest', 'oldest', 'value'];
const RANGES: LeadRange[] = ['all', 'today', 'week', 'month'];
const WAITING_TICK_MS = 60_000;
const SEARCH_DEBOUNCE_MS = 350;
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
  const [boards, setBoards] = useState<KanbanBoard[]>([]);
  const [boardId, setBoardId] = useState<number | null>(null);
  const [columnId, setColumnId] = useState<number | null>(stageId ?? null);
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [sort, setSort] = useState<LeadSort>('awaiting_reply');
  const [range, setRange] = useState<LeadRange>('all');
  const [leads, setLeads] = useState<CrmOpportunity[]>([]);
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
  const [countShift, setCountShift] = useState<Record<number, number>>({});
  const request = useRef(0);
  const actionsSheet = useRef<SheetRef>(null);
  const boardSheet = useRef<SheetRef>(null);
  const sortSheet = useRef<SheetRef>(null);

  const board = boards.find(item => item.id === boardId) ?? null;
  const column = board?.columns.find(item => item.id === columnId) ?? board?.columns[0] ?? null;
  const locale = i18n.locale.replace('_', '-');

  const loadColumn = useCallback(
    async (target: KanbanBoard, targetColumn: KanbanColumn, nextPage: number, append: boolean) => {
      const token = ++request.current;
      if (append) setLoadingMore(true);
      try {
        const result = await fetchColumnPage({
          boardId: target.id,
          columnId: targetColumn.id,
          page: nextPage,
          search: appliedSearch,
          sort,
          range,
        });
        if (token !== request.current) return;
        setLeads(current =>
          append ? [...current, ...result.opportunities] : result.opportunities,
        );
        setPage(result.page);
        setTotalPages(result.totalPages);
        setCount(result.count);
        setError('');
      } catch (loadError) {
        if (token !== request.current) return;
        setError(loadError instanceof Error ? loadError.message : i18n.t('CRM.LOAD_ERROR'));
        if (!append) setLeads([]);
      } finally {
        if (token === request.current) {
          setLoading(false);
          setLoadingMore(false);
          setRefreshing(false);
        }
      }
    },
    [appliedSearch, range, sort],
  );

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), WAITING_TICK_MS);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      setLoading(true);
      try {
        const loaded = await fetchInboxBoards(inboxId);
        if (cancelled) return;
        const picked = loaded.find(item => item.id === routeBoardId) ?? activeBoard(loaded);
        setBoards(loaded);
        setCountShift({});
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
  }, [attempt, inboxId, routeBoardId, stageId]);

  useEffect(() => {
    if (!board || !column) return;
    setLoading(true);
    void loadColumn(board, column, 1, false);
  }, [board, column, loadColumn]);

  useEffect(() => {
    if (!board || !column) return;
    return subscribeCommercialUpdated(() => {
      void loadColumn(board, column, 1, false);
    });
  }, [board, column, loadColumn]);

  useEffect(() => {
    const timer = setTimeout(() => setAppliedSearch(search.trim()), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [search]);

  const openLead = (lead: CrmOpportunity, targetStageId?: number) => {
    navigation.navigate('Opportunity', { opportunityId: lead.id, targetStageId });
  };

  const showActions = (lead: CrmOpportunity) => {
    haptic?.();
    setActionLead(lead);
    setSheetMode('actions');
    actionsSheet.current?.present();
  };

  const closeActions = () => actionsSheet.current?.dismiss();

  const removeLocally = (lead: CrmOpportunity, target?: KanbanStage) => {
    setLeads(current => current.filter(item => item.id !== lead.id));
    setCount(current => Math.max(0, current - 1));
    setCountShift(current => shiftColumnCounts(current, lead.stage.id, target?.id));
  };

  const restoreSnapshot = (snapshot: {
    leads: CrmOpportunity[];
    countShift: Record<number, number>;
    count: number;
  }) => {
    setLeads(snapshot.leads);
    setCountShift(snapshot.countShift);
    setCount(snapshot.count);
  };

  const moveTo = async (lead: CrmOpportunity, target: KanbanStage, kind: string) => {
    closeActions();
    if (kind === 'sale' || kind === 'lost') {
      openLead(lead, target.id);
      return;
    }
    const snapshot = { leads, countShift, count };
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
    const snapshot = { leads, countShift, count };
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

  const conversation = actionLead ? primaryConversation(actionLead) : undefined;
  const moveOptions = actionLead && board ? stageMoveOptions(actionLead, board, isAdmin) : [];
  const saleLocked = moveOptions.some(option => option.decision.reason === 'sale_locked');
  const pageValue = formatMoney(leadsValue(leads), 'BRL', locale);
  const emptyTitle = isAdmin ? i18n.t('CRM.COLUMN_EMPTY') : i18n.t('CRM.COLUMN_EMPTY_MINE');

  const header = (
    <View>
      <PageHeader
        title={inboxName}
        onBack={() => navigation.goBack()}
        right={
          board ? (
            <Pressable
              testID="crm-archived"
              accessibilityRole="button"
              accessibilityLabel={i18n.t('CRM.ARCHIVED')}
              hitSlop={8}
              onPress={() => navigation.navigate('Archived', { boardId: board.id, inboxName })}
              style={tailwind.style('w-11 h-11 items-center justify-center')}>
              <ArchiveIcon color={palette.ink} />
            </Pressable>
          ) : undefined
        }
      />

      {boards.length > 1 && board ? (
        <Pressable
          testID="crm-board-switch"
          accessibilityRole="button"
          accessibilityLabel={i18n.t('CRM.SWITCH_BOARD')}
          onPress={() => {
            haptic?.();
            boardSheet.current?.present();
          }}
          style={tailwind.style('flex-row items-center self-start mx-4 mb-3 h-8')}>
          <Text style={[tailwind.style('text-sm font-inter-medium-24'), { color: palette.muted }]}>
            {board.name}
          </Text>
          <ChevronDownIcon color={palette.muted} size={16} />
        </Pressable>
      ) : null}

      <View
        style={[
          tailwind.style('mx-4 mb-3 rounded-xl px-3 h-10 flex-row items-center'),
          { backgroundColor: palette.field },
        ]}>
        <SearchIcon color={palette.subtle} size={18} />
        <TextInput
          testID="crm-search"
          value={search}
          onChangeText={setSearch}
          placeholder={i18n.t('CRM.SEARCH')}
          placeholderTextColor={palette.subtle}
          returnKeyType="search"
          style={[
            tailwind.style('flex-1 ml-2 text-base font-inter-normal-20'),
            { color: palette.ink },
          ]}
        />
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={tailwind.style('px-4')}>
        {board?.columns.map(item => {
          const active = item.id === column?.id;
          return (
            <Pressable
              key={item.id}
              testID="crm-stage-tab"
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => {
                if (active) return;
                haptic?.();
                setColumnId(item.id);
              }}
              style={[
                tailwind.style('flex-row items-center h-9 px-3 rounded-full mr-1.5'),
                { backgroundColor: active ? CRM_TONES.neon : palette.field },
              ]}>
              {isGiaColumn(item) ? (
                <View style={tailwind.style('mr-1')}>
                  <SparkIcon color={active ? CRM_TONES.neonInk : CRM_TONES.violet} size={12} />
                </View>
              ) : (
                <View
                  style={[
                    tailwind.style('w-2 h-2 rounded-full mr-1.5'),
                    { backgroundColor: item.color },
                  ]}
                />
              )}
              <Text
                style={[
                  tailwind.style('text-sm font-inter-medium-24'),
                  { color: active ? CRM_TONES.neonInk : palette.ink },
                ]}>
                {item.name}
              </Text>
              <Text
                style={[
                  tailwind.style('text-xs font-inter-medium-24 ml-1.5'),
                  { color: active ? CRM_TONES.neonInk : palette.subtle },
                ]}>
                {columnCount(item, countShift)}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {board ? (
        <View style={tailwind.style('flex-row items-center px-4 mt-3 mb-2')}>
          <Text
            numberOfLines={1}
            style={[
              tailwind.style('flex-1 text-xs font-inter-medium-24'),
              { color: palette.muted },
            ]}>
            {[i18n.t('CRM.LEADS_COUNT', { count }), leads.length ? pageValue : '']
              .filter(Boolean)
              .join(' · ')}
          </Text>
          <Pressable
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
    </View>
  );

  return (
    <View style={[tailwind.style('flex-1'), { backgroundColor: palette.canvas }]}>
      <FlashList
        data={loading ? [] : leads}
        keyExtractor={item => String(item.id)}
        ListHeaderComponent={header}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            tintColor={palette.ink}
            onRefresh={() => {
              if (!board || !column) return;
              setRefreshing(true);
              void loadColumn(board, column, 1, false);
            }}
          />
        }
        contentContainerStyle={{
          paddingTop: insets.top,
          paddingBottom: tabBarHeight + FAB_HEIGHT + 32,
        }}
        ListEmptyComponent={
          loading ? (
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
        renderItem={({ item }) => (
          <OpportunityCard
            opportunity={item}
            now={now}
            locale={locale}
            isAdmin={isAdmin}
            onPress={() => openLead(item)}
            onActions={() => showActions(item)}
          />
        )}
        onEndReached={() => {
          if (!board || !column || loadingMore || page >= totalPages) return;
          void loadColumn(board, column, page + 1, true);
        }}
        onEndReachedThreshold={0.4}
      />

      {column && board ? (
        <ScalePressable
          testID="crm-create"
          accessibilityRole="button"
          accessibilityLabel={i18n.t('CRM.CREATE')}
          onPress={() => {
            haptic?.();
            navigation.navigate('CreateOpportunity', {
              columnId: column.id,
              columnName: column.name,
              inboxName,
            });
          }}
          style={[
            tailwind.style('absolute right-4 px-5 rounded-full flex-row items-center'),
            { backgroundColor: CRM_TONES.neon, bottom: tabBarHeight + 16, height: FAB_HEIGHT },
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
                testID="crm-action-conversation"
                label={i18n.t('CRM.CONVERSATION')}
                hint={`#${conversation.displayId}`}
                onPress={() => {
                  closeActions();
                  navigation.dispatch(
                    StackActions.push('ChatScreen', { conversationId: conversation.displayId }),
                  );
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

      <Sheet ref={boardSheet}>
        <View style={tailwind.style('pb-8')}>
          <SheetTitle title={i18n.t('CRM.SWITCH_BOARD')} />
          {boards.map(item => (
            <SheetRow
              key={item.id}
              label={item.name}
              selected={item.id === board?.id}
              onPress={() => {
                boardSheet.current?.dismiss();
                if (item.id === board?.id) return;
                setBoardId(item.id);
                setColumnId(item.columns[0]?.id ?? null);
              }}
            />
          ))}
        </View>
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
    </View>
  );
};

export default KanbanScreen;
