import { useTailwind } from '@/theme/useTailwind';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  SectionList,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { type SheetRef } from '@/components-next/common/sheet/Sheet';
import { SideToolbarButton } from '@/components-next/side-toolbar';
import { useSideToolbar } from '@/context';
import i18n from '@/i18n';
import type { CrmStackParamList } from '@/navigation/stack/CrmStack';
import { useChatsPalette } from '@/screens/chats/chatsPalette';
import { ChevronLeft } from '@/svg-icons';
import { useHaptic, useSideTabBarLayout, useTabBarHeight } from '@/utils';
import { showToast } from '@/utils/toastUtils';

import { CrmCircleButton } from './components/CrmCircleButton';
import { CalendarIcon, CloseIcon, SearchIcon } from './components/crmIcons';
import { PeriodRangeSheet } from './components/DashboardFilters';
import { ScheduleActionCard } from './components/ScheduleActionCard';
import { CrmMessage, CrmSpinner } from './components/crmUi';
import { scheduleWindow } from './crmModel';
import {
  groupScheduledActions,
  SCHEDULE_RANGE_SPAN,
  scheduleDefaultDays,
  scheduleListParams,
  scheduleMatchesTab,
  scheduleRangeWindow,
  scheduleSummaryParams,
  scheduleTabCounts,
  type ScheduleTab,
} from './scheduleBoard';
import { cancelScheduledAction, fetchScheduledActions, runScheduledAction } from './crmService';
import type { ScheduledActionItem } from './crmTypes';

type Props = NativeStackScreenProps<CrmStackParamList, 'ScheduledActions'>;

const TABS: { id: ScheduleTab; label: string; late: boolean }[] = [
  { id: 'all', label: 'CRM.SCHEDULE_ALL', late: false },
  { id: 'pending', label: 'CRM.FILTER_PENDING', late: false },
  { id: 'overdue', label: 'CRM.FILTER_OVERDUE', late: true },
  { id: 'failed', label: 'CRM.FILTER_FAILED', late: true },
];

const LATE = '#B42318';
const LATE_DARK = '#FCA5A5';
const SEARCH_FOCUS_DELAY_MS = 90;

const ScheduledActionsScreen = ({ navigation }: Props) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  const insets = useSafeAreaInsets();
  const tabBarHeight = useTabBarHeight();
  const sideTabBar = useSideTabBarLayout();
  const haptic = useHaptic();
  const inputRef = useRef<TextInput>(null);
  const periodSheet = useRef<SheetRef>(null);
  const generation = useRef(0);
  const [filter, setFilter] = useState<ScheduleTab>('all');
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [applied, setApplied] = useState('');
  const [customRange, setCustomRange] = useState<{ from: string; to: string } | null>(null);
  const [periodDraft, setPeriodDraft] = useState(0);
  const [actions, setActions] = useState<ScheduledActionItem[]>([]);
  const [summary, setSummary] = useState({ total: 0, pending: 0, overdue: 0, failed: 0 });
  const [clock, setClock] = useState(() => new Date());
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);

  const load = useCallback(
    async (mode: 'replace' | 'refresh') => {
      const token = ++generation.current;
      const now = new Date();
      const window = customRange
        ? scheduleRangeWindow(customRange.from, customRange.to)
        : scheduleWindow(now);
      if (!window) {
        if (token === generation.current) {
          setError(i18n.t('CRM.PERIOD_RANGE_ORDER'));
          setLoading(false);
        }
        return;
      }
      const listParams = scheduleListParams(filter, window, now, applied);
      try {
        if (filter === 'all' && listParams) {
          const page = await fetchScheduledActions(listParams);
          if (token !== generation.current) return;
          setSummary(page.summary);
          setActions(page.actions);
        } else {
          const [summaryPage, listPage] = await Promise.all([
            fetchScheduledActions(scheduleSummaryParams(window, applied)),
            listParams ? fetchScheduledActions(listParams) : Promise.resolve(null),
          ]);
          if (token !== generation.current) return;
          setSummary(summaryPage.summary);
          setActions(
            (listPage?.actions ?? []).filter(action => scheduleMatchesTab(action, filter, now)),
          );
        }
        setClock(now);
        setError('');
      } catch (loadError) {
        if (token !== generation.current) return;
        const message = loadError instanceof Error ? loadError.message : i18n.t('CRM.LOAD_ERROR');
        if (mode === 'refresh') showToast({ message });
        else setError(message);
      } finally {
        if (token === generation.current) setLoading(false);
      }
    },
    [applied, customRange, filter],
  );

  useEffect(() => {
    const timer = setTimeout(() => setApplied(search.trim()), 350);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    setLoading(true);
    setActions([]);
    void load('replace');
  }, [load]);

  useEffect(() => {
    if (!searchOpen) return undefined;
    const timer = setTimeout(() => inputRef.current?.focus(), SEARCH_FOCUS_DELAY_MS);
    return () => clearTimeout(timer);
  }, [searchOpen]);

  const goBack = useCallback(() => navigation.goBack(), [navigation]);
  const backItem = useMemo(
    () => (
      <SideToolbarButton
        icon={<ChevronLeft stroke={palette.ink} strokeWidth={2} />}
        onPress={goBack}
        accessibilityLabel={i18n.t('CONVERSATION.HEADER.BACK')}
      />
    ),
    [goBack, palette.ink],
  );
  const isSide = useSideToolbar(backItem);

  const counts = scheduleTabCounts(summary);
  const locale = i18n.locale.replace('_', '-');
  const sections = useMemo(
    () =>
      groupScheduledActions(actions, clock, locale, {
        today: i18n.t('CRM.SCHEDULE_TODAY'),
        yesterday: i18n.t('CRM.SCHEDULE_YESTERDAY'),
      }),
    [actions, clock, locale],
  );
  const defaultDays = scheduleDefaultDays(clock);
  const lateColor = palette.isDark ? LATE_DARK : LATE;
  const line = palette.isDark ? palette.hairline : '#ECECF0';

  const run = async (action: ScheduledActionItem) => {
    if (busyId != null) return;
    setBusyId(action.id);
    try {
      await runScheduledAction(action.opportunityId, action.id);
      showToast({ message: i18n.t('CRM.SCHEDULE_STARTED') });
      await load('refresh');
    } catch (runError) {
      showToast({
        message: runError instanceof Error ? runError.message : i18n.t('CRM.SCHEDULE_ERROR'),
      });
    } finally {
      setBusyId(null);
    }
  };

  const cancel = (action: ScheduledActionItem) => {
    Alert.alert(i18n.t('CRM.CANCEL_ACTION'), i18n.t('CRM.CANCEL_CONFIRM'), [
      { text: i18n.t('CRM.CANCEL'), style: 'cancel' },
      {
        text: i18n.t('CRM.CANCEL_ACTION'),
        style: 'destructive',
        onPress: () => {
          void (async () => {
            setBusyId(action.id);
            try {
              await cancelScheduledAction(action.opportunityId, action.id);
              await load('refresh');
            } catch (cancelError) {
              showToast({
                message:
                  cancelError instanceof Error ? cancelError.message : i18n.t('CRM.SCHEDULE_ERROR'),
              });
            } finally {
              setBusyId(null);
            }
          })();
        },
      },
    ]);
  };

  const closeSearch = () => {
    setSearchOpen(false);
    setSearch('');
    setApplied('');
  };

  return (
    <View
      style={[
        tailwind.style('flex-1'),
        {
          backgroundColor: palette.canvas,
          paddingTop: insets.top + (sideTabBar?.contentTopPadding ?? 0),
        },
      ]}>
      <View style={tailwind.style('flex-row items-center px-4 h-12')}>
        {isSide ? null : (
          <CrmCircleButton
            label={i18n.t('CONVERSATION.HEADER.BACK')}
            onPress={goBack}
            icon={
              <View style={{ width: 20, height: 20 }}>
                <ChevronLeft stroke={palette.ink} strokeWidth={2} />
              </View>
            }
          />
        )}
        <Text
          numberOfLines={1}
          accessibilityRole="header"
          style={[
            tailwind.style('flex-1 text-lg font-inter-semibold-20'),
            { color: palette.ink, marginLeft: isSide ? 0 : 12 },
          ]}>
          {i18n.t('CRM.SCHEDULED')}
        </Text>
        <CrmCircleButton
          testID="crm-schedule-search-toggle"
          label={searchOpen ? i18n.t('CRM.SEARCH_CLOSE') : i18n.t('CRM.SEARCH_OPEN')}
          expanded={searchOpen}
          marked={!searchOpen && applied.length > 0}
          onPress={() => {
            if (searchOpen) closeSearch();
            else setSearchOpen(true);
          }}
          icon={
            searchOpen ? (
              <CloseIcon color={palette.ink} size={20} />
            ) : (
              <SearchIcon color={palette.ink} size={20} />
            )
          }
        />
        <View style={tailwind.style('w-2')} />
        <CrmCircleButton
          testID="crm-schedule-period"
          label={i18n.t('CRM.SCHEDULE_PERIOD')}
          marked={customRange != null}
          onPress={() => {
            haptic?.();
            setPeriodDraft(current => current + 1);
            periodSheet.current?.present();
          }}
          icon={<CalendarIcon color={palette.ink} size={20} />}
        />
      </View>

      {searchOpen ? (
        <View
          style={[
            tailwind.style('mx-4 mt-2 flex-row items-center px-3.5'),
            { height: 48, borderRadius: 14, backgroundColor: palette.field },
          ]}>
          <SearchIcon color={palette.subtle} size={20} />
          <TextInput
            ref={inputRef}
            testID="crm-schedule-search"
            value={search}
            onChangeText={setSearch}
            placeholder={i18n.t('CRM.SEARCH')}
            placeholderTextColor={palette.subtle}
            returnKeyType="search"
            autoCorrect={false}
            autoCapitalize="none"
            style={[
              tailwind.style('flex-1 ml-2.5 text-base font-inter-normal-20 p-0'),
              { color: palette.ink },
            ]}
          />
          {search.length > 0 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={i18n.t('CRM.SEARCH_CLEAR')}
              hitSlop={8}
              onPress={() => setSearch('')}>
              <CloseIcon color={palette.subtle} size={18} />
            </Pressable>
          ) : null}
        </View>
      ) : null}

      <View style={tailwind.style('mt-2')}>
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            height: 1,
            backgroundColor: line,
          }}
        />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={tailwind.style('px-4')}>
          {TABS.map(tab => {
            const active = tab.id === filter;
            const count = counts[tab.id];
            return (
              <Pressable
                key={tab.id}
                testID={`crm-filter-${tab.id}`}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                accessibilityLabel={`${i18n.t(tab.label)}, ${count}`}
                onPress={() => {
                  if (tab.id === filter) return;
                  haptic?.();
                  setFilter(tab.id);
                }}
                style={[
                  tailwind.style('flex-row items-center mr-4'),
                  {
                    height: 44,
                    borderBottomWidth: 2,
                    borderBottomColor: active ? palette.ink : 'transparent',
                  },
                ]}>
                <Text
                  numberOfLines={1}
                  style={[
                    tailwind.style(
                      active ? 'text-sm font-inter-semibold-20' : 'text-sm font-inter-medium-24',
                    ),
                    { color: active ? palette.ink : palette.muted },
                  ]}>
                  {i18n.t(tab.label)}
                </Text>
                <Text
                  style={[
                    tailwind.style('text-xs font-inter-semibold-20 ml-1'),
                    { color: tab.late && count > 0 ? lateColor : palette.muted },
                  ]}>
                  {count}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <SectionList
        style={tailwind.style('flex-1')}
        sections={sections}
        keyExtractor={item => String(item.id)}
        stickySectionHeadersEnabled={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingBottom: tabBarHeight + 24,
          flexGrow: sections.length ? 0 : 1,
        }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            tintColor={palette.ink}
            onRefresh={() => {
              setRefreshing(true);
              void load('refresh').finally(() => setRefreshing(false));
            }}
          />
        }
        renderSectionHeader={({ section }) =>
          section.title ? (
            <Text
              style={[
                tailwind.style('text-xs font-inter-semibold-20 mt-4 mb-2 mx-5 uppercase'),
                { color: palette.isDark ? palette.muted : '#444444' },
              ]}>
              {section.title}
            </Text>
          ) : (
            <View style={tailwind.style('h-2')} />
          )
        }
        renderItem={({ item }) => (
          <ScheduleActionCard
            action={item}
            now={clock}
            busy={busyId === item.id}
            onOpen={() => {
              if (item.opportunityId <= 0) return;
              navigation.navigate('Opportunity', { opportunityId: item.opportunityId });
            }}
            onRun={() => void run(item)}
            onCancel={() => cancel(item)}
          />
        )}
        ListEmptyComponent={
          loading ? (
            <CrmSpinner />
          ) : (
            <CrmMessage
              title={error || i18n.t('CRM.SCHEDULE_EMPTY')}
              action={error ? i18n.t('CRM.RETRY') : undefined}
              onAction={
                error
                  ? () => {
                      setLoading(true);
                      setError('');
                      void load('replace');
                    }
                  : undefined
              }
            />
          )
        }
      />

      <PeriodRangeSheet
        sheetRef={periodSheet}
        name="crm-schedule-period"
        draft={periodDraft}
        initialFrom={customRange?.from || defaultDays.from}
        initialTo={customRange?.to || defaultDays.to}
        locale={locale}
        maxSpanDays={SCHEDULE_RANGE_SPAN}
        spanMessage={i18n.t('CRM.SCHEDULE_RANGE_SPAN')}
        resetLabel={i18n.t('CRM.SCHEDULE_RANGE_RESET')}
        onReset={() => {
          setCustomRange(null);
          periodSheet.current?.dismiss();
        }}
        onApply={range => {
          haptic?.();
          setCustomRange(range);
          periodSheet.current?.dismiss();
        }}
      />
    </View>
  );
};

export default ScheduledActionsScreen;
