import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import AppointmentScreen from '@/screens/crm/AppointmentScreen';
import ArchivedScreen from '@/screens/crm/ArchivedScreen';
import CreateAppointmentScreen from '@/screens/crm/CreateAppointmentScreen';
import CreateOpportunityScreen from '@/screens/crm/CreateOpportunityScreen';
import CrmHomeScreen from '@/screens/crm/CrmHomeScreen';
import KanbanScreen from '@/screens/crm/KanbanScreen';
import OpportunityScreen from '@/screens/crm/OpportunityScreen';
import ScheduleMessageScreen from '@/screens/crm/ScheduleMessageScreen';
import ScheduledActionsScreen from '@/screens/crm/ScheduledActionsScreen';

export type CrmStackParamList = {
  CrmHome: undefined;
  Kanban: { inboxId: number; inboxName: string; stageId?: number; boardId?: number };
  Opportunity: { opportunityId: number; targetStageId?: number };
  CreateOpportunity: { boardId: number; columnId: number; inboxId: number; inboxName: string };
  Archived: { boardId: number; inboxName: string };
  ScheduledActions: undefined;
  ScheduleMessage: { opportunityId: number; actionId: number };
  Appointment: { opportunityId: number; appointmentId: number };
  CreateAppointment: { inboxId?: number; startsAt?: string };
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
    <Stack.Screen
      options={{ headerShown: false }}
      name="ScheduleMessage"
      component={ScheduleMessageScreen}
    />
    <Stack.Screen
      options={{ headerShown: false }}
      name="Appointment"
      component={AppointmentScreen}
    />
    <Stack.Screen
      options={{ headerShown: false }}
      name="CreateAppointment"
      component={CreateAppointmentScreen}
    />
  </Stack.Navigator>
);
