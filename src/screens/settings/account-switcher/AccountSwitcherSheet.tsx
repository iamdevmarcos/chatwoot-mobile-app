import React, { useMemo } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { Sheet, type SheetRef } from '@/components-next/common/sheet/Sheet';
import i18n from '@/i18n';
import { workspaceIsOpen } from '@/store/sessions/sessionRegistry';
import { useTailwind } from '@/theme/useTailwind';
import type { Account } from '@/types/Account';

import { AccountMark } from './AccountMark';

const ROW_AVATAR = 30;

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
  const ordered = useMemo(
    () =>
      [...workspaces].sort((left, right) => {
        const leftActive = Number(left.id) === Number(activeAccountId) ? 0 : 1;
        const rightActive = Number(right.id) === Number(activeAccountId) ? 0 : 1;
        return leftActive - rightActive;
      }),
    [activeAccountId, workspaces],
  );

  return (
    <Sheet
      ref={sheetRef}
      name={name}
      maxHeight={0.72}
      scrollable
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
      }>
      <ScrollView keyboardShouldPersistTaps="handled" nestedScrollEnabled>
        {ordered.length === 0 ? (
          <Text style={tailwind.style('px-5 py-3 text-sm text-gray-700')}>
            {i18n.t('SETTINGS.ACCOUNTS_EMPTY_WORKSPACES')}
          </Text>
        ) : (
          ordered.map(account => {
            const suspended = !workspaceIsOpen(account);
            const active = Number(account.id) === Number(activeAccountId) && !suspended;
            return (
              <Pressable
                key={account.id}
                accessibilityRole="button"
                testID={`account-sheet-row-${account.id}`}
                onPress={() => onPick(account)}
                style={tailwind.style('px-5 py-3 flex-row items-center')}>
                <AccountMark name={account.name} size={ROW_AVATAR} />
                <View style={tailwind.style('flex-1 ml-3')}>
                  <Text
                    numberOfLines={1}
                    style={tailwind.style('text-base font-inter-420-20 text-gray-950')}>
                    {account.name}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={tailwind.style(
                      suspended ? 'text-sm text-yellow-800' : 'text-sm capitalize text-gray-700',
                    )}>
                    {workspaceSubtitle(account, active)}
                  </Text>
                </View>
                {active ? <Text style={tailwind.style('text-base text-green-800')}>✓</Text> : null}
              </Pressable>
            );
          })
        )}
      </ScrollView>
    </Sheet>
  );
}

function workspaceSubtitle(account: Account, active: boolean) {
  if (!workspaceIsOpen(account)) {
    return i18n.t('SETTINGS.ACCOUNTS_SUSPENDED');
  }
  if (active) {
    return i18n.t('SETTINGS.ACCOUNTS_ACTIVE');
  }
  return account.role;
}
