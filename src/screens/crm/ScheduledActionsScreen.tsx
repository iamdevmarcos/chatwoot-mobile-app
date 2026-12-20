import { useTailwind } from '@/theme/useTailwind';
import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, SectionList, Text, View } from 'react-native';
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
import { PeriodRangeSheet } from './components/DashboardFilters';
import { ScheduleFiltersSheet } from './components/ScheduleFiltersSheet';
import { ScheduleKindSegment } from './components/ScheduleKindSegment';
import { ScheduleMonthGrid } from './components/ScheduleMonthGrid';
import { ScheduleRecordCard } from './components/ScheduleRecordCard';
import {
  CalendarIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ListIcon,
  PlusIcon,
  SlidersIcon,
} from './components/crmIcons';
import { CrmMessage, CrmSpinner } from './components/crmUi';
import { isoDayFromDate } from './crmModel';
import { fetchAllSchedules, fetchSchedules } from './crmService';
import { rememberSchedules } from './scheduleCache';
import type { ScheduleFilters, ScheduleQuery, ScheduleRecord, ScheduleStatusTab } from './crmTypes';
import {
  CALENDAR_PAGE_SIZE,
  LIST_PAGE_SIZE,
  SCHEDULE_RANGE_SPAN,
  calendarRangeInView,
  calendarScheduleQuery,
  defaultScheduleQuery,
  groupScheduleRecords,
  nextCalendarRange,
  recordsInRange,
  scheduleDayTitle,
  scheduleFilterCount,
  scheduleMatchesTab,
  schedulePeriodLabel,
  schedulePeriodRange,
  scheduleQueryParams,
  scheduleTabCounts,
  shiftSchedulePeriod,
} from './scheduleModule';

type Props = NativeStackScreenProps<CrmStackParamList, 'ScheduledActions'>;

const TABS: { id: ScheduleStatusTab; label: string; late: boolean }[] = [
  { id: 'all', label: 'CRM.SCHEDULE_ALL', late: false },
  { id: 'pending', label: 'CRM.FILTER_PENDING', late: false },
  { id: 'overdue', label: 'CRM.SCHEDULES_OVERDUE', late: true },
  { id: 'failed', label: 'CRM.SCHEDULES_FAILED', late: true },
];

const LATE = '#B42318';
const LATE_DARK = '#FCA5A5';
const EMPTY_FILTERS: ScheduleFilters = { inboxes: [], assignees: [], schedulingInboxes: [] };
const LIST_TAB_PAGE_HOPS = 20;

const periodText = (query: ScheduleQuery, now: Date, locale: string, view: string) => {
  const label = schedulePeriodLabel(query, now, locale, view);
  if (label === 'overdue') return i18n.t('CRM.SCHEDULES_OVERDUE');
  if (label === 'this_month') return i18n.t('CRM.PERIOD_SHORT_MONTH');
  if (label === 'tomorrow') return i18n.t('CRM.SCHEDULES_UNTIL_TOMORROW');
  if (label === 'friday') return i18n.t('CRM.SCHEDULES_UNTIL_FRIDAY');
  if (label === 'this_week') return i18n.t('CRM.SCHEDULES_THIS_WEEK');
  return label;
};

const ScheduledActionsScreen = ({ navigation }: Props) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  const insets = useSafeAreaInsets();
  const tabBarHeight = useTabBarHeight();
  const sideTabBar = useSideTabBarLayout();
  const haptic = useHaptic();
  const filtersSheet = useRef<SheetRef>(null);
  const periodSheet = useRef<SheetRef>(null);
  const generation = useRef(0);
  const pageRef = useRef(1);
  const [query, setQuery] = useState(() => defaultScheduleQuery(new Date()));
  const [view, setView] = useState<'list' | 'calendar'>('list');
  const [records, setRecords] = useState<ScheduleRecord[]>([]);
  const [summary, setSummary] = useState({ total: 0, pending: 0, overdue: 0, failed: 0 });
  const [filters, setFilters] = useState<ScheduleFilters>(EMPTY_FILTERS);
  const [clock, setClock] = useState(() => new Date());
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [nextPage, setNextPage] = useState<number | null>(null);
  const [selectedStart, setSelectedStart] = useState(() => isoDayFromDate(new Date()));
  const [selectedEnd, setSelectedEnd] = useState(() => isoDayFromDate(new Date()));
  const [periodDraft, setPeriodDraft] = useState(0);

  const load = useCallback(
    async (mode: 'replace' | 'refresh' | 'more') => {
      const token = ++generation.current;
      const now = new Date();
      const next = mode === 'more' ? pageRef.current + 1 : 1;
      const active = view === 'calendar' ? calendarScheduleQuery(query) : query;
      const params = scheduleQueryParams(
        active,
        now,
        next,
        view === 'calendar' ? CALENDAR_PAGE_SIZE : LIST_PAGE_SIZE,
      );
      if (!params) {
        if (token === generation.current) {
          setError(i18n.t('CRM.PERIOD_RANGE_ORDER'));
          setLoading(false);
        }
        return;
      }
      try {
        const result =
          view === 'calendar'
            ? await fetchAllSchedules(active.kind, params)
            : await fetchSchedules(active.kind, params);
        if (token !== generation.current) return;
        const visibleOf = (records: ScheduleRecord[]) =>
          view === 'calendar'
            ? records
            : records.filter(record => scheduleMatchesTab(record, query.tab, now));
        let pageRecords = visibleOf(result.records);
        let pageNumber = next;
        let upcoming = view === 'calendar' ? null : result.nextPage;
        let hops = 0;
        while (
          view === 'list' &&
          pageRecords.length === 0 &&
          upcoming &&
          hops < LIST_TAB_PAGE_HOPS
        ) {
          hops += 1;
          const extra = await fetchSchedules(active.kind, {
            ...params,
            page: String(upcoming),
            skip_summary: 'true',
          });
          if (token !== generation.current) return;
          pageRecords = visibleOf(extra.records);
          pageNumber = upcoming;
          upcoming = extra.nextPage;
        }
        setRecords(current => {
          const merged = mode === 'more' ? [...current, ...pageRecords] : pageRecords;
          rememberSchedules(merged, result.filters);
          return merged;
        });
        if (mode !== 'more') setSummary(result.summary);
        if (result.filters) setFilters(result.filters);
        pageRef.current = pageNumber;
        setNextPage(upcoming);
        setClock(now);
        setError('');
      } catch (loadError) {
        if (token !== generation.current) return;
        const message =
          loadError instanceof Error ? loadError.message : i18n.t('CRM.SCHEDULES_LOAD_ERROR');
        if (mode === 'refresh') showToast({ message });
        else setError(message);
      } finally {
        if (token === generation.current) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [query, view],
  );

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      void load('replace');
    }, [load]),
  );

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
  const locale = i18n.locale.replace('_', '-');
  const counts = scheduleTabCounts(summary);
  const lateColor = palette.isDark ? LATE_DARK : LATE;
  const line = palette.isDark ? palette.hairline : '#ECECF0';
  const range = schedulePeriodRange(query, clock);
  const calendarAnchor = range && !range.overdue ? range.start : clock;
  useEffect(() => {
    const next = calendarRangeInView(calendarAnchor, selectedStart, selectedEnd, clock);
    if (next.start !== selectedStart) setSelectedStart(next.start);
    if (next.end !== selectedEnd) setSelectedEnd(next.end);
  }, [calendarAnchor, clock, selectedEnd, selectedStart]);
  const rangeRecords = recordsInRange(records, selectedStart, selectedEnd);
  const sections = useMemo(() => {
    if (view === 'calendar') {
      if (selectedStart !== selectedEnd) {
        return groupScheduleRecords(rangeRecords, clock, locale, {
          today: i18n.t('CRM.SCHEDULE_TODAY'),
          yesterday: i18n.t('CRM.SCHEDULE_YESTERDAY'),
        });
      }
      const date = new Date(`${selectedStart}T00:00:00`);
      return [
        {
          key: selectedStart,
          title: Number.isNaN(date.getTime())
            ? ''
            : scheduleDayTitle(date.getTime(), clock, locale, {
                today: i18n.t('CRM.SCHEDULE_TODAY'),
                yesterday: i18n.t('CRM.SCHEDULE_YESTERDAY'),
              }),
          data: rangeRecords,
        },
      ];
    }
    return groupScheduleRecords(records, clock, locale, {
      today: i18n.t('CRM.SCHEDULE_TODAY'),
      yesterday: i18n.t('CRM.SCHEDULE_YESTERDAY'),
    });
  }, [clock, locale, rangeRecords, records, selectedEnd, selectedStart, view]);

  const openRecord = (record: ScheduleRecord) => {
    if (record.kind === 'appointment' || record.appointmentId) {
      navigation.navigate('Appointment', {
        opportunityId: record.opportunityId,
        appointmentId: record.kind === 'appointment' ? record.id : record.appointmentId,
      });
      return;
    }
    navigation.navigate('ScheduleMessage', {
      opportunityId: record.opportunityId,
      actionId: record.id,
    });
  };

  const applyQuery = (next: ScheduleQuery) => {
    setQuery(view === 'calendar' ? calendarScheduleQuery(next) : next);
    setRecords([]);
  };

  const tabs = query.kind === 'appointments' ? TABS.filter(tab => tab.id !== 'failed') : TABS;
  const filterCount = scheduleFilterCount(query);

  return (
    <View
      testID="crm-schedules-screen"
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
          {i18n.t('CRM.SCHEDULES_TITLE')}
        </Text>
        <CrmCircleButton
          testID="crm-schedule-filters"
          label={i18n.t('CRM.SCHEDULES_FILTERS')}
          count={filterCount}
          onPress={() => {
            haptic?.();
            filtersSheet.current?.present();
          }}
          icon={<SlidersIcon color={palette.ink} size={20} />}
        />
        <View style={tailwind.style('w-2')} />
        <CrmCircleButton
          testID="crm-schedule-view"
          label={view === 'list' ? i18n.t('CRM.SCHEDULES_CALENDAR') : i18n.t('CRM.SCHEDULES_LIST')}
          onPress={() => {
            haptic?.();
            setView(current => {
              const next = current === 'list' ? 'calendar' : 'list';
              if (next === 'calendar') {
                const snapped = calendarScheduleQuery(query);
                if (snapped.period !== query.period) applyQuery(snapped);
              }
              return next;
            });
          }}
          icon={
            view === 'list' ? (
              <CalendarIcon color={palette.ink} size={20} />
            ) : (
              <ListIcon color={palette.ink} size={20} />
            )
          }
        />
        <View style={tailwind.style('w-2')} />
        <CrmCircleButton
          testID="crm-schedule-create"
          label={i18n.t('CRM.SCHEDULES_NEW')}
          filled
          onPress={() => {
            haptic?.();
            navigation.navigate('CreateAppointment', {
              inboxId: query.inboxId ? Number(query.inboxId) : undefined,
              startsAt: view === 'calendar' ? selectedStart : undefined,
            });
          }}
          icon={<PlusIcon color={palette.canvas} size={20} />}
        />
      </View>

      <ScheduleKindSegment
        value={query.kind}
        onChange={kind => {
          haptic?.();
          applyQuery({
            ...query,
            kind,
            tab: kind === 'appointments' && query.tab === 'failed' ? 'all' : query.tab,
            status: kind === 'appointments' && query.status === 'failed' ? '' : query.status,
          });
        }}
      />

      <View style={tailwind.style('flex-row items-center px-4 mt-2.5')}>
        <CrmCircleButton
          testID="crm-schedule-prev"
          label={i18n.t('CRM.SCHEDULES_PREVIOUS')}
          onPress={() => applyQuery(shiftSchedulePeriod(query, clock, -1))}
          icon={<ChevronLeftIcon color={palette.ink} size={20} />}
        />
        <Pressable
          testID="crm-schedule-period"
          accessibilityRole="button"
          onPress={() => filtersSheet.current?.present()}
          style={[
            tailwind.style('flex-1 mx-2 flex-row items-center justify-center'),
            { height: 40, borderRadius: 12, backgroundColor: palette.field },
          ]}>
          <Text
            style={[tailwind.style('text-[15px] font-inter-medium-24'), { color: palette.ink }]}>
            {periodText(query, clock, locale, view)}
          </Text>
          <View style={tailwind.style('ml-1.5')}>
            <ChevronDownIcon color={palette.muted} size={16} />
          </View>
        </Pressable>
        <CrmCircleButton
          testID="crm-schedule-next"
          label={i18n.t('CRM.SCHEDULES_NEXT')}
          onPress={() => applyQuery(shiftSchedulePeriod(query, clock, 1))}
          icon={<ChevronRightIcon color={palette.ink} size={20} />}
        />
      </View>

      {view === 'calendar' ? (
        <ScheduleMonthGrid
          anchor={calendarAnchor}
          records={records}
          selectedStart={selectedStart}
          selectedEnd={selectedEnd}
          now={clock}
          locale={locale}
          onSelectDay={day => {
            const next = nextCalendarRange(selectedStart, selectedEnd, day);
            setSelectedStart(next.start);
            setSelectedEnd(next.end);
          }}
        />
      ) : (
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
            {tabs.map(tab => {
              const active = tab.id === query.tab;
              const count = counts[tab.id];
              return (
                <Pressable
                  key={tab.id}
                  testID={`crm-filter-${tab.id}`}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    if (tab.id === query.tab) return;
                    haptic?.();
                    applyQuery({ ...query, tab: tab.id });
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
      )}

      <SectionList
        style={tailwind.style('flex-1')}
        sections={sections}
        keyExtractor={item => `${item.kind}-${item.id}`}
        stickySectionHeadersEnabled={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingBottom: tabBarHeight + 24,
          flexGrow: sections.some(section => section.data.length) ? 0 : 1,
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
        onEndReached={() => {
          if (view !== 'list' || !nextPage || loadingMore || loading) return;
          setLoadingMore(true);
          void load('more');
        }}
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
          <ScheduleRecordCard record={item} now={clock} onOpen={() => openRecord(item)} />
        )}
        ListEmptyComponent={
          loading ? (
            <CrmSpinner />
          ) : (
            <CrmMessage
              title={error || i18n.t('CRM.SCHEDULES_EMPTY')}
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

      <ScheduleFiltersSheet
        sheetRef={filtersSheet}
        query={query}
        filters={filters}
        kind={query.kind}
        onApply={applyQuery}
        onCustom={() => {
          filtersSheet.current?.dismiss();
          setPeriodDraft(current => current + 1);
          periodSheet.current?.present();
        }}
      />
      <PeriodRangeSheet
        sheetRef={periodSheet}
        name="crm-schedule-period"
        draft={periodDraft}
        initialFrom={query.startDate || isoDayFromDate(clock)}
        initialTo={query.endDate || isoDayFromDate(clock)}
        locale={locale}
        maxSpanDays={SCHEDULE_RANGE_SPAN}
        spanMessage={i18n.t('CRM.SCHEDULE_RANGE_SPAN')}
        onApply={rangeValue => {
          applyQuery({
            ...query,
            period: 'custom',
            startDate: rangeValue.from,
            endDate: rangeValue.to,
          });
          periodSheet.current?.dismiss();
        }}
      />
    </View>
  );
};

export default ScheduledActionsScreen;
