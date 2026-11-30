import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, useWindowDimensions, View } from 'react-native';
import { WebView } from 'react-native-webview';
import type { WebViewMessageEvent } from 'react-native-webview';
import Animated from 'react-native-reanimated';

import { Icon } from '@/components-next';
import { Sheet, type SheetRef } from '@/components-next/common/sheet/Sheet';
import { useAppSelector } from '@/hooks';
import i18n from '@/i18n';
import {
  selectAuthHeaders,
  selectCurrentUserAccount,
  selectUser,
} from '@/store/auth/authSelectors';
import {
  selectInstallationUrl,
  selectLocale,
  selectTheme,
} from '@/store/settings/settingsSelectors';
import { BotIcon, CloseIcon } from '@/svg-icons';
import { useTailwind } from '@/theme/useTailwind';

import {
  giaAppContextPayload,
  giaInjectedContextScript,
  giaThemeFromApp,
  isGiaReadyMessage,
  originFromUrl,
} from './aiStatusLogic';
import {
  GIA_READY_TIMEOUT_MS,
  giaConversationStatusUrl,
  getGiaBaseUrl,
  giaWebViewSource,
} from './giaConfig';

type AiStatusSheetProps = {
  conversationId: number;
  inboxId?: number | null;
  visible: boolean;
  onClose: () => void;
};

type LoadStatus = 'loading' | 'ready' | 'error';

const HEADER_HEIGHT = 64;

export const AiStatusSheet = ({
  conversationId,
  inboxId,
  visible,
  onClose,
}: AiStatusSheetProps) => {
  const tailwind = useTailwind();
  const { height: windowHeight } = useWindowDimensions();
  const sheetRef = useRef<SheetRef>(null);
  const webviewRef = useRef<WebView>(null);
  const user = useAppSelector(selectUser);
  const currentAccount = useAppSelector(selectCurrentUserAccount);
  const headers = useAppSelector(selectAuthHeaders);
  const installationUrl = useAppSelector(selectInstallationUrl);
  const locale = useAppSelector(selectLocale);
  const theme = useAppSelector(selectTheme);
  const [status, setStatus] = useState<LoadStatus>('loading');
  const [reloadKey, setReloadKey] = useState(0);

  const sheetHeight = Math.round(windowHeight * 0.88);
  const webviewHeight = Math.max(sheetHeight - HEADER_HEIGHT, 320);
  const giaOrigin = getGiaBaseUrl();
  const iframeUrl = giaConversationStatusUrl(conversationId, inboxId);
  const webViewSource = useMemo(
    () => giaWebViewSource(iframeUrl, originFromUrl(installationUrl)),
    [iframeUrl, installationUrl],
  );
  const contextPayload = useMemo(
    () =>
      giaAppContextPayload({
        user,
        accountId: currentAccount?.id ?? user?.account_id,
        role: currentAccount?.role ?? user?.role,
        headers,
        theme: giaThemeFromApp(theme, tailwind.isDark),
        locale,
        originUrl: originFromUrl(installationUrl),
      }),
    [currentAccount, headers, installationUrl, locale, tailwind.isDark, theme, user],
  );
  const injectedScript = useMemo(() => giaInjectedContextScript(contextPayload), [contextPayload]);

  useEffect(() => {
    if (visible) {
      setStatus('loading');
      sheetRef.current?.present();
      return;
    }
    sheetRef.current?.dismiss();
  }, [visible]);

  const sendContext = useCallback(() => {
    webviewRef.current?.injectJavaScript(injectedScript);
  }, [injectedScript]);

  useEffect(() => {
    if (!visible) return undefined;
    const first = setTimeout(sendContext, 400);
    const second = setTimeout(sendContext, 1200);
    return () => {
      clearTimeout(first);
      clearTimeout(second);
    };
  }, [reloadKey, sendContext, visible]);

  useEffect(() => {
    if (!visible || status !== 'loading') return undefined;
    const timer = setTimeout(() => setStatus('error'), GIA_READY_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [reloadKey, status, visible]);

  const onMessage = (event: WebViewMessageEvent) => {
    const raw = event.nativeEvent.data;
    if (raw === 'chatwoot-dashboard-app:fetch-info') {
      sendContext();
      return;
    }
    if (isGiaReadyMessage(raw, giaOrigin)) {
      setStatus('ready');
    }
  };

  const retry = () => {
    setStatus('loading');
    setReloadKey(current => current + 1);
  };

  return (
    <Sheet ref={sheetRef} height={sheetHeight} onDismiss={onClose}>
      <View style={{ height: sheetHeight - 28 }}>
        <View style={tailwind.style('px-4 pb-3')}>
          <View style={tailwind.style('flex-row items-center gap-2.5')}>
            <View
              style={tailwind.style('h-7 w-7 rounded-lg bg-blue-100 items-center justify-center')}>
              <Icon icon={<BotIcon stroke={tailwind.color('text-blue-800')} />} size={17} />
            </View>
            <View style={tailwind.style('flex-1')}>
              <Animated.Text
                style={tailwind.style('text-[15px] font-inter-semibold-20 text-gray-950')}>
                {i18n.t('CONVERSATION.HEADER.AI_STATUS.TITLE')}
              </Animated.Text>
              <Animated.Text
                style={tailwind.style('text-[12px] font-inter-normal-20 text-gray-700')}>
                {i18n.t('CONVERSATION.HEADER.AI_STATUS.SUBTITLE', { id: conversationId })}
              </Animated.Text>
            </View>
            <Pressable
              hitSlop={8}
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel={i18n.t('CONVERSATION.HEADER.CLOSE')}>
              <Icon icon={<CloseIcon stroke={tailwind.color('text-gray-950')} />} size={20} />
            </Pressable>
          </View>
        </View>
        <View style={{ height: webviewHeight, overflow: 'hidden' }}>
          {status !== 'error' ? (
            <WebView
              key={reloadKey}
              ref={webviewRef}
              originWhitelist={['*']}
              source={webViewSource}
              style={{ width: '100%', height: webviewHeight, backgroundColor: 'transparent' }}
              containerStyle={{ height: webviewHeight }}
              javaScriptEnabled
              domStorageEnabled
              sharedCookiesEnabled
              thirdPartyCookiesEnabled
              nestedScrollEnabled
              startInLoadingState
              autoManageStatusBarEnabled={false}
              injectedJavaScriptBeforeContentLoaded={injectedScript}
              injectedJavaScript={injectedScript}
              onLoadEnd={() => {
                sendContext();
                setStatus(current => (current === 'error' ? current : 'ready'));
              }}
              onMessage={onMessage}
              onError={() => setStatus('error')}
            />
          ) : null}
          {status === 'loading' ? (
            <View style={tailwind.style('absolute inset-0 items-center justify-center bg-white')}>
              <ActivityIndicator />
            </View>
          ) : null}
          {status === 'error' ? (
            <View style={tailwind.style('flex-1 items-center justify-center px-8')}>
              <Animated.Text
                style={tailwind.style(
                  'text-[15px] font-inter-semibold-20 text-gray-950 text-center',
                )}>
                {i18n.t('CONVERSATION.HEADER.AI_STATUS.ERROR_TITLE')}
              </Animated.Text>
              <Animated.Text
                style={tailwind.style(
                  'text-[13px] font-inter-normal-20 text-gray-700 text-center mt-1',
                )}>
                {i18n.t('CONVERSATION.HEADER.AI_STATUS.ERROR_DESCRIPTION')}
              </Animated.Text>
              <Pressable
                onPress={retry}
                style={tailwind.style(
                  'mt-4 h-10 px-4 rounded-lg bg-gray-100 items-center justify-center',
                )}>
                <Animated.Text
                  style={tailwind.style('text-[15px] font-inter-medium-24 text-gray-950')}>
                  {i18n.t('CONVERSATION.HEADER.AI_STATUS.RETRY')}
                </Animated.Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      </View>
    </Sheet>
  );
};
