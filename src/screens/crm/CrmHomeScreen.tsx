import { useTailwind } from '@/theme/useTailwind';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useCallback, useRef, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components-next';
import { type SheetRef } from '@/components-next/common/sheet/Sheet';
import { useAppDispatch, useAppSelector } from '@/hooks';
import i18n from '@/i18n';
import { useChatsPalette } from '@/screens/chats/chatsPalette';
import { AccountMark } from '@/screens/settings/account-switcher/AccountMark';
import { AccountSwitcherSheet } from '@/screens/settings/account-switcher/AccountSwitcherSheet';
import { useAccountSessions } from '@/screens/settings/account-switcher/useAccountSessions';
import {
  selectAccounts,
  selectCurrentUserAccount,
  selectCurrentUserAccountId,
  selectUser,
} from '@/store/auth/authSelectors';
import { workspaceIsOpen } from '@/store/sessions/sessionRegistry';
import { BadgeCheckIcon } from '@/svg-icons/common/BadgeCheck';
import { CaretBottomSmall } from '@/svg-icons';
import type { Account } from '@/types/Account';
import { useHaptic, useTabBarHeight } from '@/utils';
import { switchAccount } from '@/utils/accountUtils';
import { showToast } from '@/utils/toastUtils';

import {
  chartStageFilter,
  cumulativeCounts,
  customRangeIssue,
  dashboardQuery,
  hasCrmAdminAccess,
  inboxesForFilter,
  isOfficialWhatsappInbox,
  periodRangeLabel,
  scopedDailyCounts,
  toggleStageFilter,
} from './crmModel';
import { fetchCrmDashboard, isCanceledRequest } from './crmService';
import {
  CRM_TONES,
  CrmMessage,
  DashboardSkeleton,
  ScalePressable,
  SectionTitle,
  StageChart,
} from './components/crmUi';
import { KanbanPickerSheet, PeriodRangeSheet } from './components/DashboardFilters';
import { PeriodSegment } from './components/PeriodSegment';
import { CheckIcon, ChevronDownIcon, ChevronRightIcon } from './components/crmIcons';
import { hexTint } from './colorModel';
import type {
  CrmDashboard,
  DashboardInbox,
  DashboardPeriod,
  DashboardPreset,
  DashboardRange,
} from './crmTypes';
import type { CrmStackParamList } from '@/navigation/stack/CrmStack';

const PERIODS: DashboardPreset[] = ['last_7', 'last_30', 'month', 'last_90'];

const CrmHomeScreen = () => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  const insets = useSafeAreaInsets();
  const tabBarHeight = useTabBarHeight();
  const haptic = useHaptic();
  const dispatch = useAppDispatch();
  const account = useAppSelector(selectCurrentUserAccount);
  const accountId = useAppSelector(selectCurrentUserAccountId);
  const workspaces = useAppSelector(selectAccounts) ?? [];
  const user = useAppSelector(selectUser);
  const isAdmin = hasCrmAdminAccess(account?.role, user?.type);
  const navigation = useNavigation<NativeStackNavigationProp<CrmStackParamList>>();
  const accountSheet = useRef<SheetRef>(null);
  const kanbanSheet = useRef<SheetRef>(null);
  const rangeSheet = useRef<SheetRef>(null);
  const { active, activeExpired } = useAccountSessions();
  const [dashboard, setDashboard] = useState<CrmDashboard | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [period, setPeriod] = useState<DashboardPeriod>('month');
  const [customRange, setCustomRange] = useState<DashboardRange | null>(null);
  const [rangeDraft, setRangeDraft] = useState(0);
  const [inboxId, setInboxId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [scopedAccountId, setScopedAccountId] = useState(accountId);
  const request = useRef(0);

  if (scopedAccountId !== accountId) {
    request.current += 1;
    setScopedAccountId(accountId);
    setDashboard(null);
    setLoading(true);
    setRefreshing(false);
    setError('');
    setInboxId(null);
    setSelected([]);
  }

  const load = useCallback(
    async (target: DashboardPeriod, range: DashboardRange | null) => {
      const token = ++request.current;
      setLoading(true);
      try {
        const result = await fetchCrmDashboard(
          dashboardQuery(target, new Date(), range),
          accountId,
        );
        if (token !== request.current) return;
        setDashboard(result);
        setError('');
      } catch (loadError) {
        if (token !== request.current || isCanceledRequest(loadError)) return;
        setError(loadError instanceof Error ? loadError.message : i18n.t('CRM.LOAD_ERROR'));
      } finally {
        if (token === request.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [accountId],
  );

  useFocusEffect(
    useCallback(() => {
      void load(period, customRange);
    }, [load, period, customRange]),
  );

  const locale = i18n.locale.replace('_', '-');
  const activeInboxId =
    dashboard && inboxId != null && dashboard.inboxes.some(inbox => inbox.id === inboxId)
      ? inboxId
      : null;
  const visibleInboxes = dashboard ? inboxesForFilter(dashboard.inboxes, activeInboxId) : [];
  const chartFilter = dashboard
    ? chartStageFilter(dashboard.inboxes, activeInboxId, selected)
    : { stageIds: selected, scoped: false };
  const counts = dashboard
    ? scopedDailyCounts(dashboard.newOpportunities, chartFilter.stageIds, chartFilter.scoped)
    : [];
  const query = dashboardQuery(period, new Date(), customRange);
  const range = periodRangeLabel(
    dashboard?.period.start || query.from,
    dashboard?.period.end || query.to,
    locale,
  );

  const accountName = account?.name || i18n.t('SETTINGS.ACCOUNTS');
  const kanbanLabel =
    dashboard?.inboxes.find(inbox => inbox.id === activeInboxId)?.name ??
    i18n.t('CRM.INBOX_ALL_HINT');

  const openAccountScreen = (screen: 'Accounts' | 'AddAccount', params?: { email: string }) => {
    accountSheet.current?.dismiss();
    navigation.getParent()?.navigate('Settings', { screen, params });
  };

  const onPickWorkspace = (workspace: Account) => {
    if (!workspaceIsOpen(workspace)) {
      showToast({ message: i18n.t('SETTINGS.ACCOUNTS_WORKSPACE_SUSPENDED') });
      return;
    }
    if (Number(workspace.id) === Number(accountId) || switchAccount(dispatch, workspace.id)) {
      accountSheet.current?.dismiss();
    }
  };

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
    <View style={[tailwind.style('flex-1'), { backgroundColor: palette.canvas }]}>
      <ScrollView
        style={tailwind.style('flex-1')}
        contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: tabBarHeight + 28 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void load(period, customRange);
            }}
            tintColor={palette.ink}
          />
        }>
        <View
          style={{
            marginTop: 8,
            marginHorizontal: 16,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={i18n.t('SETTINGS.ACCOUNTS')}
            testID="crm-account-switcher"
            onPress={() => {
              haptic?.();
              accountSheet.current?.present();
            }}
            style={{
              flexShrink: 1,
              flexDirection: 'row',
              alignItems: 'center',
              paddingVertical: 4,
              paddingRight: 6,
            }}>
            <AccountMark
              name={accountName}
              expired={activeExpired}
              size={28}
              fill={palette.field}
              ink={palette.ink}
              ring={palette.canvas}
            />
            <Text
              numberOfLines={1}
              style={{
                flexShrink: 1,
                marginLeft: 8,
                color: palette.ink,
                fontSize: 15,
                lineHeight: 20,
                fontFamily: 'Inter-500-24',
                includeFontPadding: false,
                textAlignVertical: 'center',
              }}>
              {accountName}
            </Text>
            <Icon
              icon={<CaretBottomSmall fill={palette.muted} />}
              size={10}
              style={{ marginLeft: 6 }}
            />
          </Pressable>
          {dashboard && dashboard.inboxes.length > 0 ? (
            <Pressable
              testID="crm-kanban-filter"
              accessibilityRole="button"
              accessibilityLabel={kanbanLabel}
              onPress={() => {
                haptic?.();
                kanbanSheet.current?.present();
              }}
              style={{
                flexShrink: 1,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
                height: 36,
                paddingHorizontal: 12,
                borderRadius: 18,
                backgroundColor: palette.field,
              }}>
              <Text
                numberOfLines={1}
                style={{
                  flexShrink: 1,
                  color: palette.ink,
                  fontSize: 14,
                  lineHeight: 18,
                  fontFamily: 'Inter-500-24',
                  includeFontPadding: false,
                  textAlignVertical: 'center',
                }}>
                {kanbanLabel}
              </Text>
              <ChevronDownIcon color={palette.ink} size={16} />
            </Pressable>
          ) : null}
        </View>
        {activeExpired ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              if (active?.user.email) {
                openAccountScreen('AddAccount', { email: active.user.email });
              }
            }}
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

        <View style={tailwind.style('px-4 pb-1 mt-3')}>
          <Text
            style={[tailwind.style('text-[32px] font-inter-semibold-20'), { color: palette.ink }]}>
            {i18n.t('CRM.TITLE')}
          </Text>
          <Text
            style={[
              tailwind.style('text-sm font-inter-normal-20 mt-0.5'),
              { color: palette.muted },
            ]}>
            {i18n.t(isAdmin ? 'CRM.SCOPE_ALL' : 'CRM.SCOPE_MINE')}
          </Text>
          {range ? (
            <Text
              style={[tailwind.style('text-sm font-inter-normal-20'), { color: palette.muted }]}>
              {range}
            </Text>
          ) : null}
        </View>

        <PeriodSegment
          periods={PERIODS}
          value={period}
          customActive={period === 'custom'}
          onChange={item => {
            if (item === period) return;
            haptic?.();
            setCustomRange(null);
            setPeriod(item);
          }}
          onCustom={() => {
            haptic?.();
            setRangeDraft(current => current + 1);
            rangeSheet.current?.present();
          }}
        />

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
              void load(period, customRange);
            }}
          />
        ) : null}

        {dashboard && dashboard.inboxes.length === 0 ? (
          <CrmMessage title={i18n.t('CRM.EMPTY')} body={i18n.t('CRM.EMPTY_BODY')} />
        ) : null}

        {dashboard && visibleInboxes.length === 0 && activeInboxId != null ? (
          <CrmMessage title={i18n.t('CRM.INBOX_EMPTY')} />
        ) : null}

        {visibleInboxes.length > 0 ? <SectionTitle title={i18n.t('CRM.BY_STAGE')} /> : null}

        {visibleInboxes.map(inbox => (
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
                counts={counts}
                dates={dashboard.newOpportunities.map(day => day.date)}
                total={counts.reduce((sum, count) => sum + count, 0)}
              />
            </View>
          </>
        ) : null}
      </ScrollView>
      <AccountSwitcherSheet
        name="crm-account-switcher"
        sheetRef={accountSheet}
        workspaces={workspaces}
        activeAccountId={accountId}
        onPick={onPickWorkspace}
        onManage={() => openAccountScreen('Accounts')}
      />
      <KanbanPickerSheet
        sheetRef={kanbanSheet}
        inboxes={(dashboard?.inboxes ?? []).map(inbox => ({
          id: inbox.id,
          name: inbox.name,
          official: isOfficialWhatsappInbox(inbox.provider),
        }))}
        activeInboxId={activeInboxId}
        onPick={nextId => {
          haptic?.();
          setSelected([]);
          setInboxId(nextId);
          kanbanSheet.current?.dismiss();
        }}
      />
      <PeriodRangeSheet
        sheetRef={rangeSheet}
        draft={rangeDraft}
        initialFrom={dashboard?.period.start || query.from}
        initialTo={dashboard?.period.end || query.to}
        locale={locale}
        onApply={range => {
          if (customRangeIssue(range.from, range.to)) return;
          haptic?.();
          setCustomRange(range);
          setPeriod('custom');
          rangeSheet.current?.dismiss();
        }}
      />
    </View>
  );
};

const TINT_LIGHT = 0.1;
const TINT_DARK = 0.2;
const DISABLED_OPACITY = 0.6;
const CHEVRON_SIZE = 16;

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
  const [officialHint, setOfficialHint] = useState(false);
  const official = isOfficialWhatsappInbox(inbox.provider);
  const officialLabel = i18n.t('CRM.OFFICIAL_WHATSAPP');
  const boards = inbox.boards.length ? inbox.boards : [{ id: 0, name: '' }];
  const singleBoard = boards.length === 1;
  const boardNames = inbox.boards
    .map(board => board.name)
    .filter(Boolean)
    .join(' · ');
  const tint = palette.isDark ? TINT_DARK : TINT_LIGHT;

  return (
    <View
      testID="crm-inbox"
      style={[
        tailwind.style('mx-4 mb-3 rounded-[20px] p-4'),
        {
          backgroundColor: palette.canvas,
          borderColor: palette.hairline,
          borderWidth: 1,
          opacity: inbox.kanbanEnabled ? 1 : DISABLED_OPACITY,
        },
      ]}>
      <View style={tailwind.style('flex-row items-start mb-4')}>
        <View style={tailwind.style('flex-1 mr-3')}>
          <View style={tailwind.style('flex-row items-center')}>
            <Text
              numberOfLines={1}
              style={[
                tailwind.style('text-[17px] font-inter-semibold-20'),
                { color: palette.ink, flexShrink: 1 },
              ]}>
              {inbox.name}
            </Text>
            {official ? (
              <Pressable
                testID="crm-official-api"
                accessibilityRole="button"
                accessibilityLabel={officialLabel}
                accessibilityState={{ expanded: officialHint }}
                hitSlop={8}
                onPress={() => setOfficialHint(open => !open)}
                style={tailwind.style('ml-1')}>
                <BadgeCheckIcon size={15} color={palette.muted} />
              </Pressable>
            ) : null}
          </View>
          {official && officialHint ? (
            <Text
              style={[
                tailwind.style('text-xs font-inter-normal-20 mt-1'),
                { color: palette.muted },
              ]}>
              {officialLabel}
            </Text>
          ) : null}
          <Text
            numberOfLines={1}
            style={[
              tailwind.style('text-[13px] font-inter-normal-20 mt-0.5'),
              { color: palette.muted },
            ]}>
            {inbox.kanbanEnabled
              ? boardNames || i18n.t('CRM.INBOX_TOTAL', { count: inbox.total })
              : i18n.t('CRM.KANBAN_DISABLED', { inbox: inbox.name })}
          </Text>
        </View>
        <View style={tailwind.style('items-end')}>
          <Text
            style={[
              tailwind.style('text-[28px] leading-[32px] font-inter-semibold-20'),
              { color: palette.ink, fontVariant: ['tabular-nums'] },
            ]}>
            {inbox.total}
          </Text>
          <Text style={[tailwind.style('text-xs font-inter-normal-20'), { color: palette.muted }]}>
            {i18n.t('CRM.IN_PERIOD')}
          </Text>
        </View>
      </View>

      <View style={tailwind.style('flex-row flex-wrap -mr-2')}>
        {inbox.stages.map(stage => {
          const active = selected.includes(String(stage.id));
          const filled = stage.count > 0;
          return (
            <View key={stage.id} style={[{ width: '50%' }, tailwind.style('pr-2 mb-2')]}>
              <ScalePressable
                testID="crm-stage"
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={i18n.t('CRM.FILTER_STAGE', { stage: stage.name })}
                onPress={() => onToggle(stage.id)}
                style={[
                  tailwind.style('rounded-[14px] px-3 pt-2.5 pb-3'),
                  {
                    backgroundColor: filled
                      ? hexTint(stage.color, tint, palette.field)
                      : palette.field,
                    borderColor: active ? palette.check : 'transparent',
                    borderWidth: 1.5,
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
                  {active ? <CheckIcon color={palette.check} size={CHEVRON_SIZE - 2} /> : null}
                </View>
                <Text
                  style={[
                    tailwind.style('text-[22px] leading-[28px] font-inter-semibold-20 mt-1'),
                    {
                      color: filled ? palette.ink : palette.subtle,
                      fontVariant: ['tabular-nums'],
                    },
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
                tailwind.style('mt-2 h-12 rounded-full flex-row items-center justify-center'),
                { backgroundColor: CRM_TONES.neon },
              ]}>
              <Text
                numberOfLines={1}
                style={[
                  tailwind.style('text-[15px] font-inter-semibold-20 mr-1'),
                  { color: CRM_TONES.neonInk },
                ]}>
                {singleBoard || !board.name
                  ? i18n.t('CRM.OPEN_KANBAN')
                  : i18n.t('CRM.OPEN_KANBAN_BOARD', { board: board.name })}
              </Text>
              <ChevronRightIcon color={CRM_TONES.neonInk} size={CHEVRON_SIZE} />
            </ScalePressable>
          ))
        : null}
    </View>
  );
};

export default CrmHomeScreen;
