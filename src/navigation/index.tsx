import React, { useCallback, useEffect, useRef } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import {
  getMessaging,
  getInitialNotification,
  onMessage,
  onNotificationOpenedApp,
  setBackgroundMessageHandler,
} from '@react-native-firebase/messaging';
import { getStateFromPath } from '@react-navigation/native';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';

import { LogoSpinner } from '@/components-next';
import { useTailwind } from '@/theme/useTailwind';
import { DefaultTheme, DarkTheme, NavigationContainer } from '@react-navigation/native';
import { AppTabs } from './tabs/AppTabs';
import { OngoingCallBar } from '@/screens/call';
import { isCallCancelPush, isCallPush } from '@/utils/callNotifications';
import i18n from 'i18n';
import { navigationRef } from '@/utils/navigationUtils';
import { bindNotificationPresses } from '@/utils/pushPresentation';
import {
  findConversationLinkFromPush,
  findNotificationFromFCM,
  presentForegroundNotification,
} from '@/utils/pushUtils';
import { extractConversationIdFromUrl } from '@/utils/conversationUtils';
import { useAppSelector } from '@/hooks';
import { selectInstallationUrl, selectLocale } from '@/store/settings/settingsSelectors';
import { selectCurrentUserAccountId, selectLoggedIn } from '@/store/auth/authSelectors';
import { resolveAccountSwitch, switchAccount } from '@/utils/accountUtils';
import { SSO_CALLBACK_URL } from '@/constants';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { RefsProvider } from '@/context';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { transformNotification } from '@/utils/camelCaseKeys';
import { SsoUtils } from '@/utils/ssoUtils';
import { useAppDispatch } from '@/hooks';
import { APP_FONTS } from '@/theme/fonts';
import { LoginTransitionProvider } from '@/screens/auth/login-transition/LoginTransition';

bindNotificationPresses();

setBackgroundMessageHandler(getMessaging(), async remoteMessage => {
  if (isCallPush(remoteMessage.data) || isCallCancelPush(remoteMessage.data)) return;
});

export const AppNavigationContainer = () => {
  const tailwind = useTailwind();
  const navigationTheme = tailwind.isDark ? DarkTheme : DefaultTheme;
  const [fontsLoaded] = useFonts(APP_FONTS);

  const routeNameRef = useRef<string | undefined>(undefined);
  const dispatch = useAppDispatch();

  const installationUrl = useAppSelector(selectInstallationUrl);
  const locale = useAppSelector(selectLocale);
  const currentAccountId = useAppSelector(selectCurrentUserAccountId);
  const isLoggedIn = useAppSelector(selectLoggedIn);

  useEffect(
    () =>
      onMessage(getMessaging(), async message => {
        if (isCallPush(message.data) || isCallCancelPush(message.data)) {
          return;
        }
        await presentForegroundNotification(message);
      }),
    [],
  );

  const linking = {
    prefixes: [installationUrl, SSO_CALLBACK_URL],
    config: {
      screens: {
        ChatScreen: {
          path: 'app/accounts/:accountId/conversations/:conversationId/:primaryActorId?/:primaryActorType?',
          parse: {
            accountId: (accountId: string) => parseInt(accountId),
            conversationId: (conversationId: string) => parseInt(conversationId),
            primaryActorId: (primaryActorId: string) => parseInt(primaryActorId),
            primaryActorType: (primaryActorType: string) => decodeURIComponent(primaryActorType),
          },
        },
      },
    },
    // getStateFromPath: App running, receives deep link - handles SSO callbacks and conversation navigation
    getStateFromPath: (path: string, config: Parameters<typeof getStateFromPath>[1]) => {
      // Handle SSO callback - App running, receives deep link
      if (path.includes(SSO_CALLBACK_URL) || path.includes('auth/saml')) {
        const ssoParams = SsoUtils.parseCallbackUrl(`chatwootapp://${path}`);
        // Handle both success and error cases
        SsoUtils.handleSsoCallback(ssoParams, dispatch);
        // Return undefined to prevent navigation change for SSO callback
        return undefined;
      }

      let primaryActorId = null;
      let primaryActorType = null;
      let accountId = null;
      const state = getStateFromPath(path, config);
      const { routes } = state || {};

      const conversationId = extractConversationIdFromUrl({
        url: path,
      });

      if (!conversationId) {
        return;
      }

      if (routes && routes[0]) {
        const { params } = routes[0];
        primaryActorId = (params as { primaryActorId?: number })?.primaryActorId;
        primaryActorType = (params as { primaryActorType?: string })?.primaryActorType;
        accountId = (params as { accountId?: number })?.accountId;
      }

      const targetAccountId = resolveAccountSwitch(accountId);
      if (targetAccountId && !switchAccount(dispatch, targetAccountId)) return undefined;

      return {
        routes: [
          {
            name: 'ChatScreen',
            params: {
              conversationId: conversationId,
              primaryActorId,
              primaryActorType,
            },
          },
        ],
      };
    },
    // getInitialURL: App starting up from deep link - handles SSO callbacks and push notifications
    async getInitialURL() {
      // Check if app was opened from a deep link
      const url = await Linking.getInitialURL();

      if (url != null) {
        // Handle SSO callback - App starting up from deep link
        if (url.includes(SSO_CALLBACK_URL)) {
          const ssoParams = SsoUtils.parseCallbackUrl(url);
          // Handle both success and error cases
          SsoUtils.handleSsoCallback(ssoParams, dispatch);
          return null; // Don't navigate for SSO callback
        }
        return url;
      }

      // getInitialNotification: When the application is opened from a quit state.
      const message = await getInitialNotification(getMessaging());
      if (message) {
        const notification = findNotificationFromFCM({ message });
        if (notification) {
          const camelCaseNotification = transformNotification(notification);
          const conversationLink = findConversationLinkFromPush({
            notification: camelCaseNotification,
            installationUrl,
            currentAccountId,
          });
          if (conversationLink) {
            return conversationLink;
          }
        }
      }
      return undefined;
    },
    // subscribe: App backgrounded, receives deep link - handles SSO callbacks and push notifications
    subscribe(listener: (arg0: string) => void) {
      const onReceiveURL = ({ url }: { url: string }) => {
        // Handle SSO callback - App backgrounded, receives deep link
        if (url.includes(SSO_CALLBACK_URL)) {
          const ssoParams = SsoUtils.parseCallbackUrl(url);
          // Handle both success and error cases
          SsoUtils.handleSsoCallback(ssoParams, dispatch);
          return; // Don't pass SSO callback to navigation
        }
        listener(url);
      };

      // Listen to incoming links from deep linking
      const subscription = Linking.addEventListener('url', onReceiveURL);

      //onNotificationOpenedApp: When the application is running, but in the background.
      const unsubscribeNotification = onNotificationOpenedApp(getMessaging(), message => {
        if (message) {
          const notification = findNotificationFromFCM({ message });
          if (notification) {
            const camelCaseNotification = transformNotification(notification);

            const conversationLink = findConversationLinkFromPush({
              notification: camelCaseNotification,
              installationUrl,
              currentAccountId,
            });
            if (conversationLink) {
              listener(conversationLink);
            }
          }
        }
      });

      return () => {
        subscription.remove();
        unsubscribeNotification();
      };
    },
  };

  i18n.locale = locale;

  const onLayoutRootView = useCallback(async () => {
    if (fontsLoaded) {
      await SplashScreen.hideAsync();
    }
  }, [fontsLoaded]);

  if (!fontsLoaded) {
    return null;
  }

  return (
    <NavigationContainer
      theme={{
        ...navigationTheme,
        colors: {
          ...navigationTheme.colors,
          background: tailwind.color('bg-white')!,
          card: tailwind.color('bg-white')!,
          text: tailwind.color('text-gray-950')!,
          border: tailwind.color('gray-200')!,
        },
      }}
      linking={linking}
      ref={navigationRef}
      onReady={() => {
        routeNameRef.current = navigationRef.current?.getCurrentRoute()?.name;
      }}
      onStateChange={async () => {
        routeNameRef.current = navigationRef.current?.getCurrentRoute()?.name;
      }}
      fallback={
        <View style={styles.navigationLoader}>
          <LogoSpinner />
        </View>
      }>
      <View style={styles.navigationLayout} onLayout={onLayoutRootView}>
        {isLoggedIn ? <StatusBar style={tailwind.isDark ? 'light' : 'dark'} /> : null}
        <AppTabs />
      </View>
    </NavigationContainer>
  );
};
export const AppNavigator = () => {
  return (
    <GestureHandlerRootView style={styles.navigationLayout}>
      <KeyboardProvider>
        <RefsProvider>
          <SafeAreaProvider>
            <LoginTransitionProvider>
              <OngoingCallBar>
                <AppNavigationContainer />
              </OngoingCallBar>
            </LoginTransitionProvider>
          </SafeAreaProvider>
        </RefsProvider>
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
};

const styles = StyleSheet.create({
  navigationLayout: {
    flex: 1,
  },
  navigationLoader: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
