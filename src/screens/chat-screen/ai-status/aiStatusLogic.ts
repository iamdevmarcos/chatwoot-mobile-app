import type { AuthHeaders } from '@/store/auth/authTypes';
import type { User } from '@/types/User';

export const AI_INBOX_ACTIVE = 'active';

export const canSeeAiStatus = (aiStatus?: string | null): boolean => aiStatus === AI_INBOX_ACTIVE;

type GiaTheme = 'light' | 'dark';

export const giaThemeFromApp = (theme: string, isDark: boolean): GiaTheme => {
  if (theme === 'dark') return 'dark';
  if (theme === 'light') return 'light';
  return isDark ? 'dark' : 'light';
};

type GiaAppContextInput = {
  user: User | null | undefined;
  accountId?: number | null;
  role?: string | null;
  headers: AuthHeaders | null | undefined;
  theme: GiaTheme;
  locale: string;
  originUrl: string;
};

export const giaSessionCredentials = (headers: AuthHeaders | null | undefined) => {
  if (!headers?.['access-token'] || !headers.uid || !headers.client) return null;
  return {
    'access-token': headers['access-token'],
    'token-type': 'Bearer',
    client: headers.client,
    uid: headers.uid,
  };
};

export const giaAppContextPayload = (input: GiaAppContextInput) => {
  const { user, accountId, role, headers, theme, locale, originUrl } = input;
  return {
    event: 'appContext',
    data: {
      currentAgent: {
        id: user?.id,
        name: user?.name,
        email: user?.email,
        accountId: accountId ?? user?.account_id ?? null,
        role: role ?? user?.role,
        isSuperAdmin: user?.type === 'SuperAdmin',
      },
      sessionCredentials: giaSessionCredentials(headers),
      theme,
      locale,
      originUrl,
    },
  };
};

export const originFromUrl = (url: string): string => {
  try {
    return new URL(url).origin;
  } catch {
    return url.replace(/\/$/, '');
  }
};

export const giaInjectedContextScript = (
  payload: ReturnType<typeof giaAppContextPayload>,
): string => {
  const serialized = JSON.stringify(payload);
  const origin = JSON.stringify(payload.data.originUrl);
  return `(function(){var data=${JSON.stringify(serialized)};var origin=${origin};function sendContext(){try{window.dispatchEvent(new MessageEvent('message',{data:data,origin:origin}));}catch(e){}}window.addEventListener('message',function(e){if(e.data==='chatwoot-dashboard-app:fetch-info'){sendContext();}});try{var target=window.parent||window;var original=target.postMessage.bind(target);target.postMessage=function(msg,targetOrigin){if(msg==='chatwoot-dashboard-app:fetch-info'){setTimeout(sendContext,0);}try{if(window.ReactNativeWebView){window.ReactNativeWebView.postMessage(typeof msg==='string'?msg:JSON.stringify(msg));}}catch(err){}try{original(msg,targetOrigin||'*');}catch(err){}};}catch(e){}sendContext();setTimeout(sendContext,300);setTimeout(sendContext,1200);})();true;`;
};

export const isGiaReadyMessage = (
  raw: string,
  giaOrigin: string,
  eventOrigin?: string,
): boolean => {
  if (eventOrigin && eventOrigin !== giaOrigin) return false;
  if (raw === 'chatwoot-dashboard-app:fetch-info') return true;
  try {
    const parsed = JSON.parse(raw) as { event?: string; type?: string };
    return parsed?.event === 'ready' || parsed?.type === 'gia-ready';
  } catch {
    return false;
  }
};
