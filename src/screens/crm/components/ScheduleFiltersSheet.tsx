import React, { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Sheet, type SheetRef } from '@/components-next/common/sheet/Sheet';
import i18n from '@/i18n';
import { useChatsPalette, useSheetPalette } from '@/screens/chats/chatsPalette';
import { useTailwind } from '@/theme/useTailwind';

import type {
  ScheduleFilters,
  ScheduleKindFilter,
  SchedulePeriodId,
  ScheduleQuery,
} from '../crmTypes';
import { CalendarIcon, ChevronDownIcon, CloseIcon } from './crmIcons';
import { CRM_TONES, CrmButton } from './crmUi';

const PERIODS: { id: SchedulePeriodId; label: string; custom?: boolean }[] = [
  { id: 'tomorrow', label: 'CRM.SCHEDULES_UNTIL_TOMORROW' },
  { id: 'friday', label: 'CRM.SCHEDULES_UNTIL_FRIDAY' },
  { id: 'this_week', label: 'CRM.SCHEDULES_THIS_WEEK' },
  { id: 'this_month', label: 'CRM.PERIOD_SHORT_MONTH' },
  { id: 'overdue', label: 'CRM.SCHEDULES_OVERDUE' },
  { id: 'custom', label: 'CRM.SCHEDULES_CUSTOM', custom: true },
];

const MESSAGE_STATUSES = ['pending', 'processing', 'completed', 'cancelled', 'failed'];
const APPOINTMENT_STATUSES = ['pending', 'cancelled'];
const FILTER_SHEET_MAX_HEIGHT = 0.92;

const statusLabel = (status: string) => {
  if (status === 'pending') return i18n.t('CRM.STATUS_PENDING');
  if (status === 'processing') return i18n.t('CRM.STATUS_PROCESSING');
  if (status === 'completed') return i18n.t('CRM.STATUS_COMPLETED');
  if (status === 'cancelled') return i18n.t('CRM.STATUS_CANCELLED');
  if (status === 'failed') return i18n.t('CRM.STATUS_FAILED');
  return status;
};

const FilterSelect = ({
  label,
  value,
  onPress,
}: {
  label: string;
  value: string;
  onPress: () => void;
}) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={[
        tailwind.style('flex-row items-center px-3.5'),
        {
          minHeight: 56,
          borderRadius: 14,
          backgroundColor: palette.isDark ? palette.field : '#F6F6F8',
        },
      ]}>
      <View style={tailwind.style('flex-1')}>
        <Text style={[tailwind.style('text-xs font-inter-normal-20'), { color: palette.muted }]}>
          {label}
        </Text>
        <Text
          numberOfLines={1}
          style={[tailwind.style('text-base font-inter-normal-20 mt-0.5'), { color: palette.ink }]}>
          {value}
        </Text>
      </View>
      <ChevronDownIcon color={palette.muted} size={18} />
    </Pressable>
  );
};

export const ScheduleFiltersSheet = ({
  sheetRef,
  query,
  filters,
  kind,
  onApply,
  onCustom,
}: {
  sheetRef: React.RefObject<SheetRef | null>;
  query: ScheduleQuery;
  filters: ScheduleFilters;
  kind: ScheduleKindFilter;
  onApply: (next: ScheduleQuery) => void;
  onCustom: () => void;
}) => {
  const tailwind = useTailwind();
  const palette = useSheetPalette();
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState(query);
  const [picker, setPicker] = useState<'inbox' | 'assignee' | 'status' | null>(null);

  useEffect(() => {
    setDraft(query);
    setPicker(null);
  }, [query]);

  const statuses = kind === 'appointments' ? APPOINTMENT_STATUSES : MESSAGE_STATUSES;
  const inboxName =
    filters.inboxes.find(item => String(item.id) === draft.inboxId)?.name ||
    i18n.t('CRM.SCHEDULES_ALL');
  const assigneeName =
    filters.assignees.find(item => String(item.id) === draft.assigneeId)?.name ||
    i18n.t('CRM.SCHEDULES_ALL');
  const situation = draft.status ? statusLabel(draft.status) : i18n.t('CRM.SCHEDULES_ALL');

  const pick = (field: 'inboxId' | 'assigneeId' | 'status', value: string) => {
    setDraft(current => ({ ...current, [field]: value }));
    setPicker(null);
  };

  return (
    <Sheet ref={sheetRef} name="crm-schedule-filters" autoSize maxHeight={FILTER_SHEET_MAX_HEIGHT}>
      <View style={{ paddingBottom: Math.max(insets.bottom, 16) }}>
        <View style={tailwind.style('flex-row items-center justify-between px-4 h-11')}>
          <Text style={[tailwind.style('text-lg font-inter-semibold-20'), { color: palette.ink }]}>
            {i18n.t('CRM.SCHEDULES_FILTERS')}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={i18n.t('CRM.SCHEDULES_CLOSE')}
            onPress={() => sheetRef.current?.dismiss()}
            style={[
              tailwind.style('items-center justify-center'),
              { width: 40, height: 40, borderRadius: 20, backgroundColor: palette.field },
            ]}>
            <CloseIcon color={palette.ink} size={20} />
          </Pressable>
        </View>
        <View style={tailwind.style('px-4 pb-4')}>
          <Text
            style={[
              tailwind.style('text-xs font-inter-semibold-20 mt-4 mb-2 uppercase'),
              { color: palette.isDark ? palette.muted : '#444444' },
            ]}>
            {i18n.t('CRM.SCHEDULE_PERIOD')}
          </Text>
          <View style={tailwind.style('flex-row flex-wrap')}>
            {PERIODS.map(period => {
              const selected =
                draft.period === period.id ||
                (period.id === 'this_month' && draft.period === 'month');
              return (
                <Pressable
                  key={period.id}
                  testID={`crm-schedule-period-${period.id}`}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => {
                    if (period.custom) {
                      onCustom();
                      return;
                    }
                    setDraft(current => ({ ...current, period: period.id, tab: 'all' }));
                  }}
                  style={[
                    tailwind.style('flex-row items-center mr-2 mb-2 px-3.5'),
                    {
                      height: 40,
                      borderRadius: 20,
                      backgroundColor: selected ? palette.ink : palette.field,
                    },
                  ]}>
                  {period.custom ? (
                    <View style={tailwind.style('mr-1.5')}>
                      <CalendarIcon color={selected ? palette.canvas : palette.ink} size={16} />
                    </View>
                  ) : null}
                  <Text
                    style={[
                      tailwind.style('text-sm font-inter-medium-24'),
                      { color: selected ? palette.canvas : palette.ink },
                    ]}>
                    {i18n.t(period.label)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Text
            style={[
              tailwind.style('text-xs font-inter-semibold-20 mt-4 mb-2 uppercase'),
              { color: palette.isDark ? palette.muted : '#444444' },
            ]}>
            {i18n.t('CRM.SCHEDULES_DETAILS')}
          </Text>
          <View style={{ gap: 10 }}>
            <FilterSelect
              label={i18n.t('CRM.SCHEDULES_INBOX')}
              value={inboxName}
              onPress={() => setPicker(picker === 'inbox' ? null : 'inbox')}
            />
            {picker === 'inbox' ? (
              <View>
                <Pressable onPress={() => pick('inboxId', '')} style={tailwind.style('py-2')}>
                  <Text style={{ color: palette.ink }}>{i18n.t('CRM.SCHEDULES_ALL')}</Text>
                </Pressable>
                {filters.inboxes.map(item => (
                  <Pressable
                    key={item.id}
                    onPress={() => pick('inboxId', String(item.id))}
                    style={tailwind.style('py-2')}>
                    <Text style={{ color: palette.ink }}>{item.name}</Text>
                  </Pressable>
                ))}
              </View>
            ) : null}
            <FilterSelect
              label={i18n.t('CRM.SCHEDULES_ASSIGNEE')}
              value={assigneeName}
              onPress={() => setPicker(picker === 'assignee' ? null : 'assignee')}
            />
            {picker === 'assignee' ? (
              <View>
                <Pressable onPress={() => pick('assigneeId', '')} style={tailwind.style('py-2')}>
                  <Text style={{ color: palette.ink }}>{i18n.t('CRM.SCHEDULES_ALL')}</Text>
                </Pressable>
                {filters.assignees.map(item => (
                  <Pressable
                    key={item.id}
                    onPress={() => pick('assigneeId', String(item.id))}
                    style={tailwind.style('py-2')}>
                    <Text style={{ color: palette.ink }}>{item.name}</Text>
                  </Pressable>
                ))}
              </View>
            ) : null}
            <FilterSelect
              label={i18n.t('CRM.SCHEDULES_STATUS')}
              value={situation}
              onPress={() => setPicker(picker === 'status' ? null : 'status')}
            />
            {picker === 'status' ? (
              <View>
                <Pressable onPress={() => pick('status', '')} style={tailwind.style('py-2')}>
                  <Text style={{ color: palette.ink }}>{i18n.t('CRM.SCHEDULES_ALL')}</Text>
                </Pressable>
                {statuses.map(status => (
                  <Pressable
                    key={status}
                    onPress={() => pick('status', status)}
                    style={tailwind.style('py-2')}>
                    <Text style={{ color: palette.ink }}>{statusLabel(status)}</Text>
                  </Pressable>
                ))}
              </View>
            ) : null}
          </View>
          <View style={tailwind.style('flex-row items-center mt-5')}>
            <Pressable
              testID="crm-schedule-filters-clear"
              accessibilityRole="button"
              onPress={() =>
                setDraft(current => ({
                  ...current,
                  inboxId: '',
                  assigneeId: '',
                  status: '',
                  search: '',
                  period: 'this_month',
                  tab: 'all',
                }))
              }
              style={tailwind.style('h-12 px-4 justify-center')}>
              <Text
                style={[
                  tailwind.style('text-[15px] font-inter-semibold-20'),
                  { color: palette.muted },
                ]}>
                {i18n.t('CRM.SCHEDULES_CLEAR')}
              </Text>
            </Pressable>
            <View style={tailwind.style('flex-1')}>
              <CrmButton
                testID="crm-schedule-filters-apply"
                label={i18n.t('CRM.SCHEDULES_APPLY')}
                onPress={() => {
                  onApply({ ...draft, search: '' });
                  sheetRef.current?.dismiss();
                }}
              />
            </View>
          </View>
        </View>
      </View>
    </Sheet>
  );
};

export { CRM_TONES };
