import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import AppearanceScreen from '@/screens/settings/AppearanceScreen';
import ChangePasswordScreen from '@/screens/settings/ChangePasswordScreen';
import EditProfileScreen from '@/screens/settings/EditProfileScreen';
import MessageSignatureScreen from '@/screens/settings/MessageSignatureScreen';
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
    </Stack.Navigator>
  );
};
