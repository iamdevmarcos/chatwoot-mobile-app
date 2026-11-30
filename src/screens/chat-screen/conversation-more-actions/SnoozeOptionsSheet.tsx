import React, { useEffect, useRef } from 'react';
import { Pressable, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { BottomSheetHeader } from '@/components-next';
import { Sheet, type SheetRef } from '@/components-next/common/sheet/Sheet';
import i18n from '@/i18n';
import { useTailwind } from '@/theme/useTailwind';

import type { SnoozeUntilOption } from './moreActionsLogic';

const OPTIONS: { key: SnoozeUntilOption; labelKey: string }[] = [
  { key: 'until_next_reply', labelKey: 'CONVERSATION.SNOOZE_UNTIL_NEXT_REPLY' },
  { key: 'until_tomorrow', labelKey: 'CONVERSATION.SNOOZE_UNTIL_TOMORROW' },
  { key: 'until_next_week', labelKey: 'CONVERSATION.SNOOZE_UNTIL_NEXT_WEEK' },
];

type SnoozeOptionsSheetProps = {
  visible: boolean;
  onClose: () => void;
  onSelect: (option: SnoozeUntilOption) => void;
};

export const SnoozeOptionsSheet = ({ visible, onClose, onSelect }: SnoozeOptionsSheetProps) => {
  const tailwind = useTailwind();
  const sheetRef = useRef<SheetRef>(null);

  useEffect(() => {
    if (visible) {
      sheetRef.current?.present();
      return;
    }
    sheetRef.current?.dismiss();
  }, [visible]);

  return (
    <Sheet ref={sheetRef} autoSize onDismiss={onClose}>
      <BottomSheetHeader headerText={i18n.t('CONVERSATION.SNOOZE')} />
      <View style={tailwind.style('py-1 pl-3')}>
        {OPTIONS.map((option, index) => (
          <Pressable
            key={option.key}
            onPress={() => onSelect(option.key)}
            style={tailwind.style('flex-row items-center')}>
            <Animated.View
              style={tailwind.style(
                'flex-1 py-[11px] pr-3',
                index !== OPTIONS.length - 1 ? 'border-b-[1px] border-blackA-A3' : '',
              )}>
              <Animated.Text
                style={tailwind.style(
                  'text-base text-gray-950 font-inter-420-20 leading-[21px] tracking-[0.16px]',
                )}>
                {i18n.t(option.labelKey)}
              </Animated.Text>
            </Animated.View>
          </Pressable>
        ))}
      </View>
    </Sheet>
  );
};
