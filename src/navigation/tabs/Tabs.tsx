import { useTailwind } from '@/theme/useTailwind';
import { useCallback, useEffect, useRef } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import i18n from '@/i18n';
import { authActions } from '@/store/auth/authActions';
import { setSentryUser } from '@/utils/sentryUtils';

import { useAppDispatch, useAppSelector } from '@/hooks';
import {
  selectUser,
  selectAuthHeaders,
  selectCurrentUserAccount,
  selectPubSubToken,
  selectUserId,
  selectCurrentUserAccountId,
} from '@/store/auth/authSelectors';
import { handoffDeadSession } from '@/store/sessions/sessionHandoff';
import { ensureCurrentSession } from '@/store/sessions/sessionsSlice';
import { selectWebSocketUrl } from '@/store/settings/settingsSelectors';

import { getUserPermissions } from '@/utils/permissionUtils';
import { useSideTabBarLayout } from '@/utils';
import { SideToolbarProvider } from '@/context';
import { CONVERSATION_PERMISSIONS } from 'constants/permissions';

import { ConversationStack, CrmStack, SettingsStack } from '../stack';

import { selectInstallationUrl } from '@/store/settings/settingsSelectors';
import { selectFilters } from '@/store/conversation/conversationFilterSlice';
import type { AssigneeTypes, ConversationStatus } from '@/types/common/ConversationStatus';
import { conversationActions } from '@/store/conversation/conversationActions';
import { settingsActions } from '@/store/settings/settingsActions';
import { selectChatwootVersion } from '@/store/settings/settingsSelectors';
import { checkServerSupport } from '@/utils/serverUtils';
import { inboxActions } from '@/store/inbox/inboxActions';
import { labelActions } from '@/store/label/labelActions';
import actionCableConnector from '@/utils/actionCable';
import { setCurrentState } from '@/store/conversation/conversationHeaderSlice';
import AnalyticsHelper from '@/utils/analyticsUtils';
import { clearAllDeliveredNotifications } from '@/utils/pushUtils';
import { dashboardAppActions } from '@/store/dashboard-app/dashboardAppActions';
import { customAttributeActions } from '@/store/custom-attribute/customAttributeActions';
import { accountActions } from '@/store/account/accountActions';
import { clearSelection } from '@/store/conversation/conversationSelectedSlice';
import { getIsOnline, subscribeNetwork } from '@/store/offline/networkReachability';
import { runCallReadiness } from '@/screens/call/utils/callReadiness';
import { RESULTS, checkNotifications, requestNotifications } from 'react-native-permissions';
import { getMessaging, onTokenRefresh } from '@react-native-firebase/messaging';
import { GuidedTourProvider } from '@/screens/guided-tour/GuidedTourProvider';
import { CustomTabBar } from './CustomTabBar';

const Tab = createBottomTabNavigator();

export const Tabs = () => {
  const tailwind = useTailwind();
  const dispatch = useAppDispatch();
  const sideTabBar = useSideTabBarLayout();
  const user = useAppSelector(selectUser);
  const authHeaders = useAppSelector(selectAuthHeaders);
  const installationUrl = useAppSelector(selectInstallationUrl);
  const chatwootVersion = useAppSelector(selectChatwootVersion);
  const currentAccount = useAppSelector(selectCurrentUserAccount);
  const currentAccountRole = currentAccount?.role;
  const pubSubToken = useAppSelector(selectPubSubToken);
  const userId = useAppSelector(selectUserId);
  const accountId = useAppSelector(selectCurrentUserAccountId);
  const webSocketUrl = useAppSelector(selectWebSocketUrl);
  const filters = useAppSelector(selectFilters);

  useEffect(() => {
    let cancelled = false;

    const boot = async () => {
      const session = await dispatch(authActions.validateSession()).unwrap();
      if (cancelled) {
        return;
      }
      if (session === 'unauthorized') {
        await handoffDeadSession(dispatch);
        return;
      }
      if (!getIsOnline()) return;

      dispatch(authActions.getProfile());
      dispatch(
        conversationActions.fetchConversations({
          status: filters.status as ConversationStatus,
          assigneeType: filters.assignee_type as AssigneeTypes,
          page: 1,
          sortBy: filters.sort_by,
          inboxId: parseInt(filters.inbox_id, 10) || 0,
        }),
      );
      const inboxesLoaded = dispatch(inboxActions.fetchInboxes());
      askForPermissions(inboxesLoaded);
      initActionCable();
      dispatch(labelActions.fetchLabels());
      dispatch(setCurrentState('none'));
      dispatch(clearSelection());
      dispatch(dashboardAppActions.index());
      dispatch(customAttributeActions.index());
      dispatch(accountActions.show());
      initAnalytics();
      initSentry();
      initPushNotifications();
    };

    void boot();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const askForPermissions = useCallback(async (inboxesLoaded: Promise<unknown>) => {
    try {
      const { status } = await checkNotifications();
      if (status !== RESULTS.GRANTED) await requestNotifications(['alert', 'sound', 'badge']);
      await inboxesLoaded;
      await runCallReadiness();
    } catch {
      // Prompt failures must not prevent registration.
    }
    dispatch(settingsActions.saveDeviceDetails());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const initAnalytics = useCallback(async () => {
    if (user) {
      AnalyticsHelper.identify(user);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const initPushNotifications = useCallback(async () => {
    clearAllDeliveredNotifications();
  }, []);

  useEffect(
    () =>
      onTokenRefresh(getMessaging(), () => {
        dispatch(settingsActions.saveDeviceDetails());
      }),
    [dispatch],
  );

  const initSentry = useCallback(async () => {
    setSentryUser(user, installationUrl);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const initActionCable = useCallback(async () => {
    if (pubSubToken && webSocketUrl && accountId && userId) {
      actionCableConnector.init({ pubSubToken, webSocketUrl, accountId, userId });
    }
  }, [accountId, pubSubToken, userId, webSocketUrl]);

  // Re-run the account-scoped bootstrap when the active account changes, e.g. after a
  // cross-account push switch while the tabs stay mounted (mount is handled above).
  const isInitialAccountMount = useRef(true);
  useEffect(() => {
    if (isInitialAccountMount.current) {
      isInitialAccountMount.current = false;
      return;
    }
    dispatch(inboxActions.fetchInboxes());
    dispatch(labelActions.fetchLabels());
    dispatch(dashboardAppActions.index());
    dispatch(customAttributeActions.index());
    dispatch(accountActions.show());
    initActionCable();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accountId, userId]);

  useEffect(() => {
    if (user && authHeaders) {
      dispatch(ensureCurrentSession({ user, headers: authHeaders }));
    }
  }, [authHeaders, dispatch, user]);

  useEffect(() => {
    dispatch(settingsActions.getChatwootVersion({ installationUrl: installationUrl }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [installationUrl]);

  useEffect(() => {
    return subscribeNetwork(online => {
      if (!online) return;
      dispatch(authActions.getProfile());
      dispatch(inboxActions.fetchInboxes());
      dispatch(labelActions.fetchLabels());
      dispatch(dashboardAppActions.index());
      dispatch(customAttributeActions.index());
      dispatch(accountActions.show());
      initActionCable();
    });
  }, [dispatch, initActionCable]);

  const userPermissions = user ? getUserPermissions(user, user.account_id) : [];

  // Checking if user has conversation permission to show inbox and conversations tabs
  const hasConversationPermission = CONVERSATION_PERMISSIONS.some(permission =>
    userPermissions.includes(permission),
  );

  const checkAppVersion = useCallback(async () => {
    if (chatwootVersion) {
      checkServerSupport({
        installedVersion: chatwootVersion,
        userRole: currentAccountRole,
      });
    }
  }, [chatwootVersion, currentAccountRole]);

  useEffect(() => {
    checkAppVersion();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <SideToolbarProvider>
      <GuidedTourProvider>
        <Tab.Navigator
          tabBar={CustomTabBar}
          initialRouteName="Conversations"
          sceneContainerStyle={
            sideTabBar
              ? {
                  backgroundColor: tailwind.color('bg-white'),
                  [sideTabBar.edge === 'right' ? 'paddingRight' : 'paddingLeft']:
                    sideTabBar.contentPadding,
                }
              : undefined
          }>
          {hasConversationPermission && (
            <Tab.Screen
              name="Conversations"
              options={{
                headerShown: false,
                tabBarAccessibilityLabel: i18n.t('FOOTER.CONVERSATION'),
                tabBarTestID: 'tab-conversations',
              }}
              component={ConversationStack}
            />
          )}
          <Tab.Screen
            name="Crm"
            options={{
              headerShown: false,
              tabBarAccessibilityLabel: i18n.t('FOOTER.CRM'),
              tabBarTestID: 'tab-crm',
            }}
            component={CrmStack}
          />
          <Tab.Screen
            name="Settings"
            options={{
              headerShown: false,
              tabBarAccessibilityLabel: i18n.t('FOOTER.SETTINGS'),
              tabBarTestID: 'tab-settings',
            }}
            component={SettingsStack}
          />
        </Tab.Navigator>
      </GuidedTourProvider>
    </SideToolbarProvider>
  );
};
