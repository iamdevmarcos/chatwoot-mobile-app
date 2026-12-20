import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import React, { useState } from 'react';
import { Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Sheet, type SheetRef } from '@/components-next/common/sheet/Sheet';
import i18n from '@/i18n';
import { useChatsPalette } from '@/screens/chats/chatsPalette';
import { BadgeCheckIcon } from '@/svg-icons/common/BadgeCheck';
import { useTailwind } from '@/theme/useTailwind';

import {
  boundedRangeIssue,
  customRangeIssue,
  dateFromIsoDay,
  isoDayFromDate,
  periodDateLabel,
} from '../crmModel';
import { CRM_TONES, CrmButton, SheetTitle } from './crmUi';

export type KanbanChoice = {
  id: number;
  name: string;
  official?: boolean;
};

const LIST_MAX_HEIGHT = 0.72;
const MAX_KANBAN_ROWS_WITHOUT_SCROLL = 8;
const LIST_BOTTOM_GAP = 16;

export const KanbanPickerSheet = ({
  sheetRef,
  inboxes,
  activeInboxId,
  onPick,
}: {
  sheetRef: React.RefObject<SheetRef | null>;
  inboxes: KanbanChoice[];
  activeInboxId: number | null;
  onPick: (inboxId: number | null) => void;
}) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  const insets = useSafeAreaInsets();
  const choices = [{ id: null, name: i18n.t('CRM.INBOX_ALL_HINT'), official: false }, ...inboxes];
  const scrolls = choices.length > MAX_KANBAN_ROWS_WITHOUT_SCROLL;

  const rows = choices.map(choice => {
    const selected = choice.id === activeInboxId;
    return (
      <Pressable
        key={choice.id ?? 'all'}
        testID="crm-kanban-option"
        accessibilityRole="button"
        accessibilityState={{ selected }}
        onPress={() => onPick(choice.id)}
        style={({ pressed }) => [
          tailwind.style('flex-row items-center px-5 min-h-[52px]'),
          { backgroundColor: pressed ? palette.mist : 'transparent' },
        ]}>
        <Text
          numberOfLines={1}
          style={[tailwind.style('shrink text-base font-inter-normal-20'), { color: palette.ink }]}>
          {choice.name}
        </Text>
        {choice.official ? (
          <View style={tailwind.style('ml-1.5')}>
            <BadgeCheckIcon size={15} color={palette.muted} />
          </View>
        ) : null}
        <View style={tailwind.style('flex-1')} />
        {selected ? (
          <Text style={[tailwind.style('text-base'), { color: palette.check }]}>✓</Text>
        ) : null}
      </Pressable>
    );
  });

  return (
    <Sheet
      ref={sheetRef}
      name="crm-kanban-picker"
      header={<SheetTitle title={i18n.t('CRM.INBOX_SECTION')} />}
      {...(scrolls ? { maxHeight: LIST_MAX_HEIGHT, scrollable: true } : { autoSize: true })}>
      {scrolls ? (
        <ScrollView keyboardShouldPersistTaps="handled" nestedScrollEnabled>
          {rows}
        </ScrollView>
      ) : (
        <View style={{ paddingBottom: Math.max(insets.bottom, LIST_BOTTOM_GAP) }}>{rows}</View>
      )}
    </Sheet>
  );
};

const RangeField = ({
  label,
  value,
  selected,
  onPress,
  testID,
}: {
  label: string;
  value: string;
  selected: boolean;
  onPress: () => void;
  testID: string;
}) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[
        tailwind.style('mx-5 mb-2 rounded-xl px-3.5 py-2.5'),
        {
          backgroundColor: selected ? palette.field : 'transparent',
          borderColor: selected ? palette.ink : palette.hairline,
          borderWidth: 1,
        },
      ]}>
      <Text style={[tailwind.style('text-xs font-inter-medium-24'), { color: palette.muted }]}>
        {label}
      </Text>
      <Text
        style={[tailwind.style('text-base font-inter-medium-24 mt-0.5'), { color: palette.ink }]}>
        {value}
      </Text>
    </Pressable>
  );
};

const PeriodRangeForm = ({
  initialFrom,
  initialTo,
  locale,
  onApply,
  maxSpanDays,
  spanMessage,
  onReset,
  resetLabel,
}: {
  initialFrom: string;
  initialTo: string;
  locale: string;
  onApply: (range: { from: string; to: string }) => void;
  maxSpanDays?: number;
  spanMessage?: string;
  onReset?: () => void;
  resetLabel?: string;
}) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  const insets = useSafeAreaInsets();
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState(initialTo);
  const [field, setField] = useState<'from' | 'to'>('from');
  const issue =
    maxSpanDays == null ? customRangeIssue(from, to) : boundedRangeIssue(from, to, maxSpanDays);
  const current = dateFromIsoDay(field === 'from' ? from : to) ?? new Date();

  const applyDate = (date: Date) => {
    const iso = isoDayFromDate(date);
    if (field === 'from') setFrom(iso);
    else setTo(iso);
  };

  const selectField = (next: 'from' | 'to') => {
    setField(next);
    if (Platform.OS !== 'android') return;
    DateTimePickerAndroid.open({
      value: dateFromIsoDay(next === 'from' ? from : to) ?? new Date(),
      mode: 'date',
      onChange: (event, date) => {
        if (event.type !== 'set' || !date) return;
        const iso = isoDayFromDate(date);
        if (next === 'from') setFrom(iso);
        else setTo(iso);
      },
    });
  };

  return (
    <View style={{ paddingBottom: Math.max(insets.bottom, 16) }}>
      <SheetTitle title={i18n.t('CRM.PERIOD_CUSTOM')} />
      <RangeField
        testID="crm-period-from"
        label={i18n.t('CRM.PERIOD_FROM')}
        value={periodDateLabel(from, locale)}
        selected={field === 'from'}
        onPress={() => selectField('from')}
      />
      <RangeField
        testID="crm-period-to"
        label={i18n.t('CRM.PERIOD_TO')}
        value={periodDateLabel(to, locale)}
        selected={field === 'to'}
        onPress={() => selectField('to')}
      />
      {Platform.OS === 'ios' ? (
        <View style={tailwind.style('px-3')}>
          <DateTimePicker
            value={current}
            mode="date"
            display="inline"
            accentColor={palette.check}
            themeVariant={palette.isDark ? 'dark' : 'light'}
            onChange={(_event, date) => {
              if (date) applyDate(date);
            }}
          />
        </View>
      ) : null}
      {issue ? (
        <Text
          style={[
            tailwind.style('mx-5 mt-1 text-sm font-inter-normal-20'),
            { color: CRM_TONES.error },
          ]}>
          {issue === 'span' && spanMessage
            ? spanMessage
            : i18n.t(issue === 'span' ? 'CRM.PERIOD_RANGE_SPAN' : 'CRM.PERIOD_RANGE_ORDER')}
        </Text>
      ) : null}
      <View style={tailwind.style('px-5 mt-3')}>
        <CrmButton
          testID="crm-period-apply"
          label={i18n.t('CRM.PERIOD_APPLY')}
          disabled={issue != null}
          onPress={() => onApply({ from, to })}
        />
        {onReset && resetLabel ? (
          <Pressable
            testID="crm-period-reset"
            accessibilityRole="button"
            onPress={onReset}
            style={tailwind.style('items-center mt-3 py-2')}>
            <Text
              style={[tailwind.style('text-sm font-inter-medium-24'), { color: palette.muted }]}>
              {resetLabel}
            </Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
};

export const PeriodRangeSheet = ({
  sheetRef,
  draft,
  initialFrom,
  initialTo,
  locale,
  onApply,
  maxSpanDays,
  spanMessage,
  onReset,
  resetLabel,
  name = 'crm-period-range',
}: {
  sheetRef: React.RefObject<SheetRef | null>;
  draft: number;
  initialFrom: string;
  initialTo: string;
  locale: string;
  onApply: (range: { from: string; to: string }) => void;
  maxSpanDays?: number;
  spanMessage?: string;
  onReset?: () => void;
  resetLabel?: string;
  name?: string;
}) => (
  <Sheet ref={sheetRef} name={name} autoSize>
    <PeriodRangeForm
      key={draft}
      initialFrom={initialFrom}
      initialTo={initialTo}
      locale={locale}
      onApply={onApply}
      maxSpanDays={maxSpanDays}
      spanMessage={spanMessage}
      onReset={onReset}
      resetLabel={resetLabel}
    />
  </Sheet>
);
