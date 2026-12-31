import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Sheet, type SheetRef } from '@/components-next/common/sheet/Sheet';
import i18n from '@/i18n';
import { useChatsPalette } from '@/screens/chats/chatsPalette';
import { CheckIcon, CloseIcon } from '@/screens/crm/components/crmIcons';
import { ConversationPeek } from '@/screens/crm/components/ConversationPeek';
import { CrmCircleButton } from '@/screens/crm/components/CrmCircleButton';
import { CRM_TONES, CrmButton } from '@/screens/crm/components/crmUi';
import { useTailwind } from '@/theme/useTailwind';

import { reasonTitle } from '../myDayCopy';
import { groupByReason } from '../myDayModel';
import type { MyDayItem, SnoozeChoice } from '../myDayTypes';
import { MyDayCard } from './MyDayCard';

const LIST_MAX_SCREEN_SHARE = 0.72;
const BOTTOM_GAP = 16;
const CHILDREN_PER_GROUP = 2;
const SECTION_INK = '#444444';

type MyDayListProps = {
  items: MyDayItem[];
  now: Date;
  failed: boolean;
  onClose: () => void;
  onRetry: () => void;
  onAction: (item: MyDayItem) => void;
  onResolve: (item: MyDayItem) => Promise<void>;
  onSnooze: (item: MyDayItem, choice: SnoozeChoice) => void;
};

const MyDayHeader = ({
  count,
  failed,
  onClose,
}: {
  count: number;
  failed: boolean;
  onClose: () => void;
}) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  const summary = i18n.t(count === 1 ? 'MY_DAY.COUNT_ONE' : 'MY_DAY.COUNT_OTHER', { count });
  return (
    <View style={tailwind.style('flex-row items-center px-4')}>
      <View style={tailwind.style('flex-1 mr-3')}>
        <Text style={[tailwind.style('text-2xl font-inter-semibold-20'), { color: palette.ink }]}>
          {i18n.t('MY_DAY.TITLE')}
        </Text>
        {count > 0 ? (
          <Text style={[tailwind.style('text-sm font-inter-normal-20'), { color: palette.muted }]}>
            {summary}
          </Text>
        ) : null}
        {failed && count > 0 ? (
          <Text
            testID="my-day-outdated"
            style={[tailwind.style('text-cxs font-inter-normal-20'), { color: palette.muted }]}>
            {i18n.t('MY_DAY.REFRESH_ERROR')}
          </Text>
        ) : null}
      </View>
      <CrmCircleButton
        label={i18n.t('MY_DAY.CLOSE')}
        testID="my-day-close"
        onPress={onClose}
        icon={<CloseIcon color={palette.ink} size={20} />}
      />
    </View>
  );
};

const MyDayEmpty = () => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  return (
    <View testID="my-day-empty" style={tailwind.style('items-center px-8 py-10')}>
      <View
        style={[
          tailwind.style('w-14 h-14 rounded-full items-center justify-center mb-4'),
          { backgroundColor: CRM_TONES.neon },
        ]}>
        <CheckIcon color={CRM_TONES.neonInk} size={26} />
      </View>
      <Text style={[tailwind.style('text-lg font-inter-semibold-20'), { color: palette.ink }]}>
        {i18n.t('MY_DAY.EMPTY_TITLE')}
      </Text>
      <Text
        style={[
          tailwind.style('text-md font-inter-normal-20 text-center mt-1'),
          { color: palette.muted },
        ]}>
        {i18n.t('MY_DAY.EMPTY_BODY')}
      </Text>
    </View>
  );
};

const MyDayFailed = ({ onRetry }: { onRetry: () => void }) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  return (
    <View testID="my-day-failed" style={tailwind.style('px-4 py-8')}>
      <Text
        style={[
          tailwind.style('text-md font-inter-normal-20 text-center mb-5'),
          { color: palette.muted },
        ]}>
        {i18n.t('MY_DAY.LOAD_ERROR')}
      </Text>
      <CrmButton testID="my-day-retry" label={i18n.t('MY_DAY.RETRY')} onPress={onRetry} />
    </View>
  );
};

const MyDayList = ({
  items,
  now,
  failed,
  onClose,
  onRetry,
  onAction,
  onResolve,
  onSnooze,
}: MyDayListProps) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [peeked, setPeeked] = useState<MyDayItem | null>(null);
  const groups = groupByReason(items);

  const openPeeked = () => {
    if (!peeked) return;
    setPeeked(null);
    onAction(peeked);
  };
  return (
    <View testID="my-day-sheet">
      <MyDayHeader count={items.length} failed={failed} onClose={onClose} />
      {items.length === 0 && !failed ? <MyDayEmpty /> : null}
      {items.length === 0 && failed ? <MyDayFailed onRetry={onRetry} /> : null}
      <ScrollView
        nestedScrollEnabled
        stickyHeaderIndices={groups.map((_, index) => index * CHILDREN_PER_GROUP)}
        showsVerticalScrollIndicator={false}
        style={{ maxHeight: Math.round(height * LIST_MAX_SCREEN_SHARE) }}
        contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, BOTTOM_GAP) }}>
        {groups.flatMap(group => [
          <View
            key={group.reason}
            style={[tailwind.style('px-5 pt-4 pb-2.5'), { backgroundColor: palette.canvas }]}>
            <Text
              style={[
                tailwind.style('text-xs font-inter-semibold-20 uppercase'),
                { color: palette.isDark ? palette.muted : SECTION_INK },
              ]}>
              {`${reasonTitle(group.reason)} · ${group.items.length}`}
            </Text>
          </View>,
          <View key={`${group.reason}-items`} style={tailwind.style('px-4 gap-2.5')}>
            {group.items.map(item => (
              <MyDayCard
                key={item.conversationId}
                item={item}
                now={now}
                onAction={() => onAction(item)}
                onPeek={() => setPeeked(item)}
                onResolve={() => onResolve(item)}
                onSnooze={choice => onSnooze(item, choice)}
              />
            ))}
          </View>,
        ])}
      </ScrollView>
      <ConversationPeek
        conversationId={peeked?.conversationId ?? null}
        name={peeked?.name || i18n.t('CRM.NO_NAME')}
        visible={peeked !== null}
        onClose={() => setPeeked(null)}
        onOpen={openPeeked}
      />
    </View>
  );
};

export const MyDaySheet = ({ visible, ...list }: MyDayListProps & { visible: boolean }) => {
  const sheetRef = useRef<SheetRef>(null);
  const presented = useRef(false);

  useEffect(() => {
    if (visible === presented.current) return;
    presented.current = visible;
    if (visible) sheetRef.current?.present();
    else sheetRef.current?.dismiss();
  }, [visible]);

  return (
    <Sheet
      ref={sheetRef}
      name="my-day"
      autoSize
      onDismiss={() => {
        presented.current = false;
        list.onClose();
      }}>
      <MyDayList {...list} />
    </Sheet>
  );
};
