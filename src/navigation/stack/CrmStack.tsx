import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import ArchivedScreen from '@/screens/crm/ArchivedScreen';
import CreateOpportunityScreen from '@/screens/crm/CreateOpportunityScreen';
import CrmHomeScreen from '@/screens/crm/CrmHomeScreen';
import KanbanScreen from '@/screens/crm/KanbanScreen';
import OpportunityScreen from '@/screens/crm/OpportunityScreen';
import ScheduledActionsScreen from '@/screens/crm/ScheduledActionsScreen';

export type CrmStackParamList = {
  CrmHome: undefined;
  Kanban: { inboxId: number; inboxName: string; stageId?: number; boardId?: number };
  Opportunity: { opportunityId: number; targetStageId?: number };
  CreateOpportunity: { boardId: number; columnId: number; inboxId: number; inboxName: string };
  Archived: { boardId: number; inboxName: string };
  ScheduledActions: undefined;
};

const Stack = createNativeStackNavigator<CrmStackParamList>();

export const CrmStack = () => (
  <Stack.Navigator initialRouteName="CrmHome">
    <Stack.Screen options={{ headerShown: false }} name="CrmHome" component={CrmHomeScreen} />
    <Stack.Screen options={{ headerShown: false }} name="Kanban" component={KanbanScreen} />
    <Stack.Screen
      options={{ headerShown: false }}
      name="Opportunity"
      component={OpportunityScreen}
    />
    <Stack.Screen
      options={{ headerShown: false }}
      name="CreateOpportunity"
      component={CreateOpportunityScreen}
    />
    <Stack.Screen options={{ headerShown: false }} name="Archived" component={ArchivedScreen} />
    <Stack.Screen
      options={{ headerShown: false }}
      name="ScheduledActions"
      component={ScheduledActionsScreen}
    />
  </Stack.Navigator>
);
