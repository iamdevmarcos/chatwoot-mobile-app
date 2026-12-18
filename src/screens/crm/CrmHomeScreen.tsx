import { useTailwind } from '@/theme/useTailwind';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useCallback, useRef, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppSelector } from '@/hooks';
import i18n from '@/i18n';
import { useChatsPalette } from '@/screens/chats/chatsPalette';
import { selectCurrentUserAccount, selectUser } from '@/store/auth/authSelectors';
import { useHaptic, useTabBarHeight } from '@/utils';

import {
  cumulativeCounts,
  dailyCounts,
  dashboardQuery,
  hasCrmAdminAccess,
  periodMonth,
  toggleStageFilter,
} from './crmModel';
import { fetchCrmDashboard } from './crmService';
import { ChevronRightIcon } from './components/crmIcons';
import {
  CRM_TONES,
  CrmMessage,
  DashboardSkeleton,
  FilterChip,
  ScalePressable,
  SectionTitle,
  StageChart,
} from './components/crmUi';
import type { CrmDashboard, DashboardInbox, DashboardPeriod } from './crmTypes';
import type { CrmStackParamList } from '@/navigation/stack/CrmStack';

const PERIODS: DashboardPeriod[] = ['month', 'last_7', 'last_30', 'last_90'];

const periodLabel = (period: DashboardPeriod) => i18n.t(`CRM.PERIOD_${period.toUpperCase()}`);

const CrmHomeScreen = () => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  const insets = useSafeAreaInsets();
  const tabBarHeight = useTabBarHeight();
  const haptic = useHaptic();
  const account = useAppSelector(selectCurrentUserAccount);
  const user = useAppSelector(selectUser);
  const isAdmin = hasCrmAdminAccess(account?.role, user?.type);
  const navigation = useNavigation<NativeStackNavigationProp<CrmStackParamList>>();
  const [dashboard, setDashboard] = useState<CrmDashboard | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [period, setPeriod] = useState<DashboardPeriod>('month');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const request = useRef(0);

  const load = useCallback(async (target: DashboardPeriod) => {
    const token = ++request.current;
    try {
      const result = await fetchCrmDashboard(dashboardQuery(target, new Date()));
      if (token !== request.current) return;
      setDashboard(result);
      setError('');
    } catch (loadError) {
      if (token !== request.current) return;
      setError(loadError instanceof Error ? loadError.message : i18n.t('CRM.LOAD_ERROR'));
    } finally {
      if (token === request.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load(period);
    }, [load, period]),
  );

  const locale = i18n.locale.replace('_', '-');
  const counts = dashboard ? dailyCounts(dashboard.newOpportunities, selected) : [];
  const scope =
    period === 'month' && dashboard
      ? periodMonth(dashboard.period.start, locale)
      : periodLabel(period).toLowerCase();

  const openBoard = (inbox: DashboardInbox, boardId?: number) => {
    haptic?.();
    const stageOnInbox = inbox.stages.find(stage => selected.includes(String(stage.id)));
    navigation.navigate('Kanban', {
      inboxId: inbox.id,
      inboxName: inbox.name,
      stageId: stageOnInbox?.id,
      boardId,
    });
  };

  return (
    <ScrollView
      style={[tailwind.style('flex-1'), { backgroundColor: palette.canvas }]}
      contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: tabBarHeight + 28 }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            void load(period);
          }}
          tintColor={palette.ink}
        />
      }>
      <View style={tailwind.style('px-4 pb-1')}>
        <Text
          style={[tailwind.style('text-[32px] font-inter-semibold-20'), { color: palette.ink }]}>
          {i18n.t('CRM.TITLE')}
        </Text>
        <Text
          style={[tailwind.style('text-sm font-inter-normal-20 mt-0.5'), { color: palette.muted }]}>
          {i18n.t(isAdmin ? 'CRM.SCOPE_ALL' : 'CRM.SCOPE_MINE', { period: scope })}
        </Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={tailwind.style('px-4 pt-3')}>
        {PERIODS.map(item => (
          <FilterChip
            key={item}
            testID="crm-period"
            label={periodLabel(item)}
            selected={item === period}
            onPress={() => {
              if (item === period) return;
              haptic?.();
              setPeriod(item);
            }}
          />
        ))}
      </ScrollView>

      <ScalePressable
        testID="crm-scheduled"
        accessibilityRole="button"
        onPress={() => {
          haptic?.();
          navigation.navigate('ScheduledActions');
        }}
        style={[
          tailwind.style('mx-4 mt-4 rounded-2xl px-4 py-3 flex-row items-center'),
          { backgroundColor: palette.field },
        ]}>
        <View style={tailwind.style('flex-1')}>
          <Text style={[tailwind.style('text-base font-inter-medium-24'), { color: palette.ink }]}>
            {i18n.t('CRM.SCHEDULED')}
          </Text>
          <Text
            style={[
              tailwind.style('text-sm font-inter-normal-20 mt-0.5'),
              { color: palette.muted },
            ]}>
            {i18n.t('CRM.SCHEDULED_HINT')}
          </Text>
        </View>
        <ChevronRightIcon color={palette.subtle} />
      </ScalePressable>

      {loading && !dashboard ? (
        <>
          <SectionTitle title={i18n.t('CRM.BY_STAGE')} />
          <DashboardSkeleton />
        </>
      ) : null}

      {error && !dashboard ? (
        <CrmMessage
          title={error}
          action={i18n.t('CRM.RETRY')}
          onAction={() => {
            setLoading(true);
            void load(period);
          }}
        />
      ) : null}

      {dashboard && dashboard.inboxes.length === 0 ? (
        <CrmMessage title={i18n.t('CRM.EMPTY')} body={i18n.t('CRM.EMPTY_BODY')} />
      ) : null}

      {dashboard && dashboard.inboxes.length > 0 ? (
        <SectionTitle title={i18n.t('CRM.BY_STAGE')} />
      ) : null}

      {dashboard?.inboxes.map(inbox => (
        <InboxCard
          key={inbox.id}
          inbox={inbox}
          selected={selected}
          onToggle={stageId => {
            haptic?.();
            setSelected(current => toggleStageFilter(current, stageId));
          }}
          onOpen={boardId => openBoard(inbox, boardId)}
        />
      ))}

      {dashboard ? (
        <>
          <SectionTitle
            title={i18n.t('CRM.NEW')}
            right={
              selected.length ? (
                <Pressable
                  accessibilityRole="button"
                  hitSlop={8}
                  onPress={() => {
                    haptic?.();
                    setSelected([]);
                  }}>
                  <Text
                    style={[
                      tailwind.style('text-sm font-inter-medium-24'),
                      { color: palette.check },
                    ]}>
                    {i18n.t('CRM.CLEAR')}
                  </Text>
                </Pressable>
              ) : undefined
            }
          />
          <View style={tailwind.style('mx-4')}>
            <StageChart
              values={cumulativeCounts(counts)}
              total={counts.reduce((sum, count) => sum + count, 0)}
            />
          </View>
        </>
      ) : null}
    </ScrollView>
  );
};

const InboxCard = ({
  inbox,
  selected,
  onToggle,
  onOpen,
}: {
  inbox: DashboardInbox;
  selected: string[];
  onToggle: (stageId: number) => void;
  onOpen: (boardId?: number) => void;
}) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  const boards = inbox.boards.length ? inbox.boards : [{ id: 0, name: '' }];

  return (
    <View
      testID="crm-inbox"
      style={[
        tailwind.style('mx-4 mb-3 rounded-3xl p-4'),
        {
          backgroundColor: palette.canvas,
          borderColor: palette.hairline,
          borderWidth: 1,
          opacity: inbox.kanbanEnabled ? 1 : 0.6,
        },
      ]}>
      <View style={tailwind.style('flex-row items-center mb-3')}>
        <View style={tailwind.style('flex-1 mr-3')}>
          <Text
            numberOfLines={1}
            style={[tailwind.style('text-base font-inter-semibold-20'), { color: palette.ink }]}>
            {inbox.name}
          </Text>
          <Text
            style={[
              tailwind.style('text-xs font-inter-normal-20 mt-0.5'),
              { color: palette.muted },
            ]}>
            {inbox.kanbanEnabled
              ? i18n.t('CRM.INBOX_TOTAL', { count: inbox.total })
              : i18n.t('CRM.KANBAN_DISABLED', { inbox: inbox.name })}
          </Text>
        </View>
        <Text style={[tailwind.style('text-2xl font-inter-semibold-20'), { color: palette.ink }]}>
          {inbox.total}
        </Text>
      </View>

      <View style={tailwind.style('flex-row flex-wrap -mr-2')}>
        {inbox.stages.map(stage => {
          const active = selected.includes(String(stage.id));
          return (
            <View key={stage.id} style={[{ width: '50%' }, tailwind.style('pr-2 mb-2')]}>
              <ScalePressable
                testID="crm-stage"
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={i18n.t('CRM.FILTER_STAGE', { stage: stage.name })}
                onPress={() => onToggle(stage.id)}
                style={[
                  tailwind.style('rounded-2xl px-3 py-2.5'),
                  {
                    backgroundColor: active ? CRM_TONES.neonTint : palette.field,
                    borderColor: active ? palette.check : 'transparent',
                    borderWidth: 1,
                  },
                ]}>
                <View style={tailwind.style('flex-row items-center')}>
                  <View
                    style={[
                      tailwind.style('w-2 h-2 rounded-full mr-1.5'),
                      { backgroundColor: stage.color },
                    ]}
                  />
                  <Text
                    numberOfLines={1}
                    style={[
                      tailwind.style('flex-1 text-xs font-inter-medium-24'),
                      { color: palette.muted },
                    ]}>
                    {stage.name}
                  </Text>
                </View>
                <Text
                  style={[
                    tailwind.style('text-xl font-inter-semibold-20 mt-1'),
                    { color: palette.ink },
                  ]}>
                  {stage.count}
                </Text>
              </ScalePressable>
            </View>
          );
        })}
      </View>

      {inbox.kanbanEnabled
        ? boards.map(board => (
            <ScalePressable
              key={board.id}
              testID="crm-open-board"
              accessibilityRole="button"
              accessibilityLabel={i18n.t('CRM.OPEN_BOARD', { inbox: board.name || inbox.name })}
              onPress={() => onOpen(board.id || undefined)}
              style={[
                tailwind.style('mt-1 h-11 rounded-xl flex-row items-center justify-center'),
                { backgroundColor: palette.ink },
              ]}>
              <Text
                numberOfLines={1}
                style={[tailwind.style('text-sm font-inter-medium-24'), { color: palette.canvas }]}>
                {board.name
                  ? i18n.t('CRM.OPEN_KANBAN_BOARD', { board: board.name })
                  : i18n.t('CRM.OPEN_KANBAN')}
              </Text>
            </ScalePressable>
          ))
        : null}
    </View>
  );
};

export default CrmHomeScreen;
