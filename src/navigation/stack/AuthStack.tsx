import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { FONT } from '@/theme/fontPreset';

import ConfigInstallationURL from '@/screens/auth/ConfigURLScreen';
import Login from '@/screens/auth/LoginScreen';
import ForgotPassword from '@/screens/auth/ForgotPassword';
import MFAScreen from '@/screens/auth/MFAScreen';
import LoginPreviewScreen from '@/screens/auth/LoginPreviewScreen';
import ChatPreviewScreen from '@/screens/auth/ChatPreviewScreen';
import type { AuthStackParamList } from './authStackTypes';
export type { AuthStackParamList } from './authStackTypes';

const Stack = createNativeStackNavigator<AuthStackParamList>();

export const AuthStack = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        headerBackTitleStyle: { fontFamily: FONT.medium },
      }}
      initialRouteName="Login">
      <Stack.Screen
        options={{
          headerShown: false,
          contentStyle: { backgroundColor: '#FFFFFF' },
          gestureEnabled: false,
        }}
        name="Login"
        component={Login}
      />
      <Stack.Screen
        options={{
          headerShown: true,
          headerBackTitle: 'Back',
          headerBackVisible: true,
          headerShadowVisible: false,
          title: '',
        }}
        name="ResetPassword"
        component={ForgotPassword}
      />
      <Stack.Screen
        options={{
          headerShown: true,
          headerBackTitle: 'Back',
          headerBackVisible: true,
          headerShadowVisible: false,
          title: '',
        }}
        name="ConfigureURL"
        component={ConfigInstallationURL}
      />
      <Stack.Screen
        options={{
          headerShown: true,
          headerBackTitle: 'Back',
          headerBackVisible: true,
          headerShadowVisible: false,
          title: '',
        }}
        name="MFAScreen"
        component={MFAScreen}
      />
      {__DEV__ ? (
        <>
          <Stack.Screen
            options={{
              headerShown: false,
              contentStyle: { backgroundColor: '#FFFFFF' },
            }}
            name="LoginPreview"
            component={LoginPreviewScreen}
          />
          <Stack.Screen
            options={{
              headerShown: false,
              contentStyle: { backgroundColor: '#F3EEE4' },
            }}
            name="ChatPreview"
            component={ChatPreviewScreen}
          />
        </>
      ) : null}
    </Stack.Navigator>
  );
};
