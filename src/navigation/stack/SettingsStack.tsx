import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import AccountsScreen from '@/screens/settings/AccountsScreen';
import AddAccountScreen from '@/screens/settings/AddAccountScreen';
import AppearanceScreen from '@/screens/settings/AppearanceScreen';
import ChangePasswordScreen from '@/screens/settings/ChangePasswordScreen';
import EditProfileScreen from '@/screens/settings/EditProfileScreen';
import MessageSignatureScreen from '@/screens/settings/MessageSignatureScreen';
import NotificationAccountScreen from '@/screens/settings/NotificationAccountScreen';
import NotificationsScreen from '@/screens/settings/NotificationsScreen';
import SettingsScreen from '@/screens/settings/SettingsScreen';

import type { SettingsStackParamList } from './settingsStackTypes';

const Stack = createNativeStackNavigator<SettingsStackParamList>();

export const SettingsStack = () => {
  return (
    <Stack.Navigator initialRouteName="SettingsScreen">
      <Stack.Screen
        options={{ headerShown: false }}
        name="SettingsScreen"
        component={SettingsScreen}
      />
      <Stack.Screen
        options={{ headerShown: false }}
        name="EditProfile"
        component={EditProfileScreen}
      />
      <Stack.Screen
        options={{ headerShown: false }}
        name="ChangePassword"
        component={ChangePasswordScreen}
      />
      <Stack.Screen
        options={{ headerShown: false }}
        name="MessageSignature"
        component={MessageSignatureScreen}
      />
      <Stack.Screen
        options={{ headerShown: false }}
        name="Appearance"
        component={AppearanceScreen}
      />
      <Stack.Screen options={{ headerShown: false }} name="Accounts" component={AccountsScreen} />
      <Stack.Screen
        options={{ headerShown: false }}
        name="AddAccount"
        component={AddAccountScreen}
      />
      <Stack.Screen
        options={{ headerShown: false }}
        name="Notifications"
        component={NotificationsScreen}
      />
      <Stack.Screen
        options={{ headerShown: false }}
        name="NotificationAccount"
        component={NotificationAccountScreen}
      />
    </Stack.Navigator>
  );
};
