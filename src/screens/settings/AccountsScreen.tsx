import { useTailwind } from '@/theme/useTailwind';
import React, { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon } from '@/components-next';
import { PageHeader } from '@/navigation/split/PageHeader';
import type { SettingsStackParamList } from '@/navigation/stack/settingsStackTypes';
import { useAppDispatch, useAppSelector } from '@/hooks';
import i18n from '@/i18n';
import { selectAccounts, selectCurrentUserAccountId } from '@/store/auth/authSelectors';
import {
  sessionIsExpired,
  workspaceIsOpen,
  type SavedSession,
} from '@/store/sessions/sessionRegistry';
import type { Account } from '@/types/Account';
import { switchAccount } from '@/utils/accountUtils';
import { compareDisplayName } from '@/utils/compareDisplayName';
import { useTabBarHeight } from '@/utils';
import { AddIcon, Trash } from '@/svg-icons';
import { showToast } from '@/utils/toastUtils';

import { AccountMark } from './account-switcher/AccountMark';
import { sessionPresence, useAccountSessions } from './account-switcher/useAccountSessions';
import { SettingsSignOut } from './components/SettingsMenu';
import { useSignOut } from './hooks/useSignOut';

const AVATAR = 40;

const AccountsScreen = () => {
  const tailwind = useTailwind();
  const navigation = useNavigation<NativeStackNavigationProp<SettingsStackParamList>>();
  const dispatch = useAppDispatch();
  const tabBarHeight = useTabBarHeight();
  const { ordered, activeUserId, switchingId, pick, remove } = useAccountSessions();
  const { isLoggingOut, confirmSignOutAll } = useSignOut();
  const activeAccountId = useAppSelector(selectCurrentUserAccountId);
  const workspaces = useAppSelector(selectAccounts);
  const orderedWorkspaces = useMemo(
    () => [...(workspaces ?? [])].sort((left, right) => compareDisplayName(left.name, right.name)),
    [workspaces],
  );
  const [confirmId, setConfirmId] = useState<number | null>(null);
  const now = Date.now();

  const openAdd = (email?: string) => {
    navigation.navigate('AddAccount', email ? { email } : undefined);
  };

  const onSessionPress = async (session: SavedSession) => {
    if (sessionIsExpired(session, Date.now())) {
      openAdd(session.user.email);
      return;
    }
    const result = await pick(session);
    if (result === 'expired') {
      openAdd(session.user.email);
    }
  };

  const onWorkspacePress = (account: Account) => {
    if (!workspaceIsOpen(account)) {
      showToast({ message: i18n.t('SETTINGS.ACCOUNTS_WORKSPACE_SUSPENDED') });
      return;
    }
    if (Number(account.id) === Number(activeAccountId)) {
      return;
    }
    switchAccount(dispatch, account.id);
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={tailwind.style('flex-1 bg-gray-50')}>
      <PageHeader title={i18n.t('SETTINGS.ACCOUNTS')} onBack={() => navigation.goBack()} />
      <ScrollView
        contentContainerStyle={tailwind.style('pt-2', `pb-[${tabBarHeight + 24}px]`)}
        keyboardShouldPersistTaps="handled">
        <View style={tailwind.style('mx-4 rounded-[13px] bg-white overflow-hidden')}>
          {ordered.map((session, index) => {
            const expired = sessionIsExpired(session, now);
            const active = session.user.id === activeUserId && !expired;
            const presence = sessionPresence(session);
            const confirming = confirmId === session.user.id;
            const busy = switchingId === session.user.id;
            return (
              <View
                key={session.user.id}
                style={tailwind.style(index > 0 ? 'border-t border-blackA-A3' : '')}>
                {confirming ? (
                  <View style={tailwind.style('px-4 py-3')}>
                    <Text style={tailwind.style('text-base font-inter-420-20 text-gray-950')}>
                      {i18n.t('SETTINGS.ACCOUNTS_REMOVE_ASK', {
                        name: session.user.name || session.user.email,
                      })}
                    </Text>
                    <View style={tailwind.style('flex-row mt-3')}>
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => setConfirmId(null)}
                        style={tailwind.style('mr-4 py-1')}>
                        <Text
                          style={tailwind.style('text-base font-inter-medium-24 text-gray-700')}>
                          {i18n.t('SETTINGS.LOGOUT_CANCEL')}
                        </Text>
                      </Pressable>
                      <Pressable
                        accessibilityRole="button"
                        testID={`saved-session-remove-${session.user.id}`}
                        onPress={() => {
                          setConfirmId(null);
                          void remove(session);
                        }}
                        style={tailwind.style('py-1')}>
                        <Text
                          style={tailwind.style('text-base font-inter-medium-24 text-ruby-800')}>
                          {i18n.t('SETTINGS.ACCOUNTS_REMOVE')}
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                ) : (
                  <View style={tailwind.style('flex-row items-center pl-3')}>
                    <Pressable
                      accessibilityRole="button"
                      testID={`saved-session-${session.user.id}`}
                      onPress={() => {
                        void onSessionPress(session);
                      }}
                      style={tailwind.style('flex-1 flex-row items-center py-3 pr-2')}>
                      <AccountMark
                        name={session.user.name || session.user.email}
                        image={session.user.thumbnail || session.user.avatar_url}
                        expired={expired}
                        size={AVATAR}
                      />
                      <View style={tailwind.style('flex-1 ml-3')}>
                        <Text
                          numberOfLines={1}
                          style={tailwind.style('text-base font-inter-420-20 text-gray-950')}>
                          {session.user.name || session.user.email}
                        </Text>
                        <Text
                          numberOfLines={1}
                          style={tailwind.style(
                            expired ? 'text-sm text-yellow-800' : 'text-sm text-gray-700',
                          )}>
                          {manageSubtitle(active, expired)}
                        </Text>
                        {presence ? (
                          <Text numberOfLines={1} style={tailwind.style('text-sm text-gray-700')}>
                            {presence}
                          </Text>
                        ) : null}
                      </View>
                      {busy ? <ActivityIndicator /> : null}
                    </Pressable>
                    {expired ? (
                      <Pressable
                        accessibilityRole="button"
                        testID={`saved-session-relogin-${session.user.id}`}
                        onPress={() => openAdd(session.user.email)}
                        style={tailwind.style('px-3 py-3')}>
                        <Text style={tailwind.style('text-sm font-inter-medium-24 text-gray-950')}>
                          {i18n.t('SETTINGS.ACCOUNTS_RELOGIN')}
                        </Text>
                      </Pressable>
                    ) : active ? null : (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={i18n.t('SETTINGS.ACCOUNTS_REMOVE')}
                        onPress={() => setConfirmId(session.user.id)}
                        style={tailwind.style('px-3 py-3')}>
                        <Icon
                          icon={<Trash stroke={tailwind.color('text-ruby-800') as string} />}
                          size={20}
                        />
                      </Pressable>
                    )}
                  </View>
                )}
              </View>
            );
          })}
          <Pressable
            accessibilityRole="button"
            testID="accounts-add"
            onPress={() => openAdd()}
            style={tailwind.style(
              'px-3 py-[14px] flex-row items-center',
              ordered.length > 0 ? 'border-t border-blackA-A3' : '',
            )}>
            <View
              style={tailwind.style(
                'w-10 h-10 rounded-full border border-dashed border-gray-700 items-center justify-center',
              )}>
              <Icon
                icon={<AddIcon stroke={tailwind.color('text-gray-950') as string} />}
                size={18}
              />
            </View>
            <Text style={tailwind.style('ml-3 text-base font-inter-420-20 text-gray-950')}>
              {i18n.t('SETTINGS.ACCOUNTS_ADD')}
            </Text>
          </Pressable>
        </View>
        <View style={tailwind.style('mt-6')}>
          <Text
            style={tailwind.style(
              'px-4 pb-3 text-sm font-inter-medium-24 tracking-[0.32px] text-gray-700',
            )}>
            {i18n.t('SETTINGS.ACCOUNTS_WORKSPACES')}
          </Text>
          <View style={tailwind.style('mx-4 rounded-[13px] bg-white overflow-hidden')}>
            {orderedWorkspaces.length === 0 ? (
              <Text style={tailwind.style('px-4 py-3 text-sm text-gray-700')}>
                {i18n.t('SETTINGS.ACCOUNTS_EMPTY_WORKSPACES')}
              </Text>
            ) : (
              orderedWorkspaces.map((account, index) => {
                const selected = Number(account.id) === Number(activeAccountId);
                const suspended = !workspaceIsOpen(account);
                return (
                  <Pressable
                    key={account.id}
                    accessibilityRole="button"
                    testID={`workspace-${account.id}`}
                    onPress={() => onWorkspacePress(account)}
                    style={tailwind.style(
                      'px-4 py-3 flex-row items-center',
                      index > 0 ? 'border-t border-blackA-A3' : '',
                    )}>
                    <View style={tailwind.style('flex-1')}>
                      <Text style={tailwind.style('text-base font-inter-420-20 text-gray-950')}>
                        {account.name}
                      </Text>
                      <Text style={tailwind.style('text-sm capitalize text-gray-700')}>
                        {suspended ? i18n.t('SETTINGS.ACCOUNTS_SUSPENDED') : account.role}
                      </Text>
                    </View>
                    {selected && !suspended ? (
                      <Text style={tailwind.style('text-base text-green-800')}>✓</Text>
                    ) : null}
                  </Pressable>
                );
              })
            )}
          </View>
        </View>
        {ordered.length > 0 ? (
          <SettingsSignOut
            label={i18n.t('SETTINGS.LOGOUT_ALL')}
            disabled={isLoggingOut}
            onPress={confirmSignOutAll}
          />
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
};

function manageSubtitle(active: boolean, expired: boolean) {
  if (expired) {
    return i18n.t('SETTINGS.ACCOUNTS_EXPIRED');
  }
  if (active) {
    return i18n.t('SETTINGS.ACCOUNTS_PROFILE_ACTIVE');
  }
  return i18n.t('SETTINGS.ACCOUNTS_CONNECTED');
}

export default AccountsScreen;
