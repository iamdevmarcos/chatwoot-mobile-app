import NetInfo, { type NetInfoState } from '@react-native-community/netinfo';

type OnlineListener = (online: boolean) => void;

let online = true;
const listeners = new Set<OnlineListener>();

export const isDeviceOnline = (
  state: Pick<NetInfoState, 'isConnected' | 'isInternetReachable'>,
): boolean => state.isConnected === true && state.isInternetReachable !== false;

export const getIsOnline = () => online;

export const setNetworkOnline = (next: boolean) => {
  if (online === next) return;
  online = next;
  listeners.forEach(listener => listener(next));
};

export const subscribeNetwork = (listener: OnlineListener) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const startNetworkMonitor = () => {
  const apply = (state: NetInfoState) => setNetworkOnline(isDeviceOnline(state));
  const unsubscribe = NetInfo.addEventListener(apply);
  NetInfo.fetch()
    .then(apply)
    .catch(() => setNetworkOnline(false));
  return unsubscribe;
};

export const resetNetworkOnlineForTests = (next = true) => {
  online = next;
  listeners.clear();
};
