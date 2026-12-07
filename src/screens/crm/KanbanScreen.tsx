import { useTailwind } from '@/theme/useTailwind';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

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
import { CrmMessage, CrmSpinner, FilterChip } from './components/crmUi';
import { activeBoard, adjacentColumn, columnStage, resolveMove } from './crmModel';
import { fetchColumnPage, fetchInboxBoards, moveOpportunity } from './crmService';
import type { CrmOpportunity, KanbanBoard, KanbanColumn, LeadRange, LeadSort } from './crmTypes';

type Props = NativeStackScreenProps<CrmStackParamList, 'Kanban'>;

const SORTS: LeadSort[] = ['awaiting_reply', 'newest', 'oldest', 'value'];
const RANGES: LeadRange[] = ['all', 'today', 'week', 'month'];
const WAITING_TICK_MS = 60_000;

const sortLabel = (sort: LeadSort) => i18n.t(`CRM.SORT_${sort.toUpperCase()}`);
const rangeLabel = (range: LeadRange) => i18n.t(`CRM.DATE_${range.toUpperCase()}`);

const blockMessage = (reason: 'archived' | 'sale_locked' | 'gia_locked') => {
  if (reason === 'sale_locked') return i18n.t('CRM.MOVE_BLOCKED_SALE');
  if (reason === 'gia_locked') return i18n.t('CRM.MOVE_BLOCKED_GIA');
  return i18n.t('CRM.MOVE_BLOCKED_ARCHIVED');
};

const KanbanScreen = ({ navigation, route }: Props) => {
  const { inboxId, inboxName, stageId } = route.params;
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  const insets = useSafeAreaInsets();
  const tabBarHeight = useTabBarHeight();
  const haptic = useHaptic();
  const account = useAppSelector(selectCurrentUserAccount);
  const user = useAppSelector(selectUser);
  const isAdmin = account?.role === 'administrator' || user?.type === 'SuperAdmin';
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
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [now, setNow] = useState(() => new Date());
  const request = useRef(0);

  const board = boards.find(item => item.id === boardId) ?? null;
  const column = board?.columns.find(item => item.id === columnId) ?? board?.columns[0] ?? null;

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
        const picked = activeBoard(loaded);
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
  }, [attempt, inboxId, stageId]);

  useEffect(() => {
    if (!board || !column) return;
    setLeads([]);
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
    const timer = setTimeout(() => setAppliedSearch(search.trim()), 350);
    return () => clearTimeout(timer);
  }, [search]);

  const openLead = (lead: CrmOpportunity, targetStageId?: number) => {
    navigation.navigate('Opportunity', { opportunityId: lead.id, targetStageId });
  };

  const move = async (lead: CrmOpportunity, direction: -1 | 1) => {
    if (!board) return;
    const next = adjacentColumn(board.columns, lead.stage.id, direction);
    if (!next) return;
    const target = columnStage(next, board);
    const decision = resolveMove(lead, target, isAdmin);
    if (decision.kind === 'blocked' && decision.reason) {
      showToast({ message: blockMessage(decision.reason) });
      return;
    }
    if (decision.kind === 'same') return;
    if (decision.kind === 'sale' || decision.kind === 'lost') {
      openLead(lead, target.id);
      return;
    }
    const previous = leads;
    setLeads(current => current.filter(item => item.id !== lead.id));
    haptic?.();
    try {
      await moveOpportunity(lead.id, target.id);
      showToast({ message: i18n.t('CRM.MOVED', { stage: target.name }) });
    } catch (moveError) {
      setLeads(previous);
      showToast({
        message: moveError instanceof Error ? moveError.message : i18n.t('CRM.MOVE_ERROR'),
      });
    }
  };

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
              onPress={() => navigation.navigate('Archived', { boardId: board.id, inboxName })}
              style={tailwind.style('px-2')}>
              <Text
                style={[tailwind.style('text-sm font-inter-medium-24'), { color: palette.ink }]}>
                {i18n.t('CRM.ARCHIVED')}
              </Text>
            </Pressable>
          ) : undefined
        }
      />
      <TextInput
        testID="crm-search"
        value={search}
        onChangeText={setSearch}
        placeholder={i18n.t('CRM.SEARCH')}
        placeholderTextColor={palette.subtle}
        style={[
          tailwind.style('mx-4 mb-3 rounded-full px-4 h-11 text-base font-inter-normal-20'),
          { backgroundColor: palette.field, color: palette.ink },
        ]}
      />
      {boards.length > 1 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={tailwind.style('mb-2')}>
          <View style={tailwind.style('flex-row px-4')}>
            {boards.map(item => (
              <FilterChip
                key={item.id}
                label={item.name}
                selected={item.id === board?.id}
                onPress={() => {
                  haptic?.();
                  setBoardId(item.id);
                  setColumnId(item.columns[0]?.id ?? null);
                }}
              />
            ))}
          </View>
        </ScrollView>
      ) : null}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={tailwind.style('mb-2')}>
        <View style={tailwind.style('flex-row px-4')}>
          {board?.columns.map(item => (
            <FilterChip
              key={item.id}
              label={item.name}
              dot={item.color}
              selected={item.id === column?.id}
              onPress={() => {
                haptic?.();
                setColumnId(item.id);
              }}
            />
          ))}
        </View>
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={tailwind.style('mb-3')}>
        <View style={tailwind.style('flex-row px-4')}>
          {SORTS.map(item => (
            <FilterChip
              key={item}
              label={sortLabel(item)}
              selected={item === sort}
              onPress={() => setSort(item)}
            />
          ))}
          {RANGES.map(item => (
            <FilterChip
              key={item}
              label={rangeLabel(item)}
              selected={item === range}
              onPress={() => setRange(item)}
            />
          ))}
        </View>
      </ScrollView>
    </View>
  );

  return (
    <View style={[tailwind.style('flex-1'), { backgroundColor: palette.canvas }]}>
      <FlatList
        data={leads}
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
        contentContainerStyle={{ paddingTop: insets.top, paddingBottom: tabBarHeight + 88 }}
        ListEmptyComponent={
          loading ? (
            <CrmSpinner />
          ) : error ? (
            <CrmMessage
              title={error}
              action={i18n.t('CRM.RETRY')}
              onAction={() => setAttempt(current => current + 1)}
            />
          ) : (
            <CrmMessage
              title={board ? i18n.t('CRM.COLUMN_EMPTY') : i18n.t('CRM.BOARDS_EMPTY')}
              body={board ? i18n.t('CRM.COLUMN_EMPTY_BODY') : undefined}
            />
          )
        }
        renderItem={({ item }) => {
          const previous = board ? adjacentColumn(board.columns, item.stage.id, -1) : null;
          const next = board ? adjacentColumn(board.columns, item.stage.id, 1) : null;
          return (
            <View>
              <OpportunityCard
                opportunity={item}
                now={now}
                locale={i18n.locale.replace('_', '-')}
                onPress={() => openLead(item)}
              />
              {previous || next ? (
                <View style={tailwind.style('flex-row justify-end px-4 mb-3')}>
                  {previous ? (
                    <MoveButton label={previous.name} onPress={() => void move(item, -1)} />
                  ) : null}
                  {next ? (
                    <MoveButton label={next.name} onPress={() => void move(item, 1)} />
                  ) : null}
                </View>
              ) : null}
            </View>
          );
        }}
        onEndReached={() => {
          if (!board || !column || loadingMore || page >= totalPages) return;
          void loadColumn(board, column, page + 1, true);
        }}
        onEndReachedThreshold={0.4}
      />
      {column && board ? (
        <Pressable
          testID="crm-create"
          accessibilityRole="button"
          accessibilityLabel={i18n.t('CRM.CREATE')}
          onPress={() =>
            navigation.navigate('CreateOpportunity', {
              columnId: column.id,
              columnName: column.name,
              inboxName,
            })
          }
          style={[
            tailwind.style('absolute right-4 h-14 px-5 rounded-full items-center justify-center'),
            { backgroundColor: palette.ink, bottom: tabBarHeight + 16 },
          ]}>
          <Text
            style={[tailwind.style('text-base font-inter-medium-24'), { color: palette.canvas }]}>
            {i18n.t('CRM.CREATE')}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
};

const MoveButton = ({ label, onPress }: { label: string; onPress: () => void }) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={[
        tailwind.style('ml-2 px-3 h-8 rounded-full items-center justify-center'),
        { backgroundColor: palette.mist },
      ]}>
      <Text
        numberOfLines={1}
        style={[
          tailwind.style('text-xs font-inter-medium-24'),
          { color: palette.ink, maxWidth: 140 },
        ]}>
        {label}
      </Text>
    </Pressable>
  );
};

export default KanbanScreen;
