import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import ChatsHomeScreen from '@/screens/chats/ChatsHomeScreen';

export type ConversationStackParamList = {
  ConversationScreen: undefined;
};

const Stack = createNativeStackNavigator<ConversationStackParamList>();

export const ConversationStack = () => {
  return (
    <Stack.Navigator initialRouteName="ConversationScreen">
      <Stack.Screen
        options={{ headerShown: false }}
        name="ConversationScreen"
        component={ChatsHomeScreen}
      />
    </Stack.Navigator>
  );
};
