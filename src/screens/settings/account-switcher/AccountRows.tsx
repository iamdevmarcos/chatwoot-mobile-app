import React, { useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';

import i18n from '@/i18n';
import { useChatsPalette } from '@/screens/chats/chatsPalette';
import { workspaceIsOpen } from '@/store/sessions/sessionRegistry';
import { useTailwind } from '@/theme/useTailwind';
import type { Account } from '@/types/Account';
import { compareDisplayName } from '@/utils/compareDisplayName';

import { AccountMark } from './AccountMark';

const ROW_AVATAR = 30;

export function AccountRows({
  workspaces,
  activeAccountId,
  onPick,
}: {
  workspaces: Account[];
  activeAccountId?: number;
  onPick: (account: Account) => void;
}) {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  const ordered = useMemo(
    () => [...workspaces].sort((left, right) => compareDisplayName(left.name, right.name)),
    [workspaces],
  );

  if (ordered.length === 0) {
    return (
      <Text style={tailwind.style('px-5 py-3 text-sm text-gray-700')}>
        {i18n.t('SETTINGS.ACCOUNTS_EMPTY_WORKSPACES')}
      </Text>
    );
  }

  return (
    <>
      {ordered.map(account => {
        const suspended = !workspaceIsOpen(account);
        const active = Number(account.id) === Number(activeAccountId) && !suspended;
        return (
          <Pressable
            key={account.id}
            accessibilityRole="button"
            testID={`account-sheet-row-${account.id}`}
            onPress={() => onPick(account)}
            style={tailwind.style('px-5 py-3 flex-row items-center')}>
            <AccountMark
              name={account.name}
              size={ROW_AVATAR}
              fill={palette.isDark ? palette.field : undefined}
            />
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
      })}
    </>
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
