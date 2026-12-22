import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Sheet, type SheetRef } from '@/components-next/common/sheet/Sheet';
import i18n from '@/i18n';
import { useTailwind } from '@/theme/useTailwind';
import type { Account } from '@/types/Account';

import { AccountRows } from './AccountRows';

const LIST_MAX_HEIGHT = 0.72;
const MAX_ACCOUNT_ROWS_WITHOUT_SCROLL = 7;
const LIST_BOTTOM_GAP = 16;

export function AccountSwitcherSheet({
  sheetRef,
  workspaces,
  activeAccountId,
  onPick,
  onManage,
  name = 'account-switcher',
}: {
  sheetRef: React.RefObject<SheetRef | null>;
  workspaces: Account[];
  activeAccountId?: number;
  onPick: (account: Account) => void;
  onManage: () => void;
  name?: string;
}) {
  const tailwind = useTailwind();
  const insets = useSafeAreaInsets();
  const scrolls = workspaces.length > MAX_ACCOUNT_ROWS_WITHOUT_SCROLL;

  const rows = (
    <AccountRows workspaces={workspaces} activeAccountId={activeAccountId} onPick={onPick} />
  );

  return (
    <Sheet
      ref={sheetRef}
      name={name}
      header={
        <View style={tailwind.style('px-5 pb-2 flex-row items-center')}>
          <Text style={tailwind.style('flex-1 text-base font-inter-medium-24 text-gray-950')}>
            {i18n.t('SETTINGS.ACCOUNTS')}
          </Text>
          <Pressable accessibilityRole="button" testID="account-sheet-manage" onPress={onManage}>
            <Text style={tailwind.style('text-base font-inter-medium-24 text-gray-700')}>
              {i18n.t('SETTINGS.ACCOUNTS_MANAGE')}
            </Text>
          </Pressable>
        </View>
      }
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
}
