import { useEffect } from 'react';
import NetInfo from '@react-native-community/netinfo';

import { useAppDispatch } from '@/hooks';
import { markInFlightMessagesScheduled } from '@/store/conversation/conversationSlice';

import { flushOfflineQueue } from './flushOfflineQueue';
import { isDeviceOnline, startNetworkMonitor, subscribeNetwork } from './networkReachability';

export const OfflineSync = () => {
  const dispatch = useAppDispatch();

  useEffect(() => {
    const unsubscribe = subscribeNetwork(online => {
      if (!online) {
        dispatch(markInFlightMessagesScheduled());
        return;
      }
      void dispatch(flushOfflineQueue());
    });
    const stop = startNetworkMonitor();
    NetInfo.fetch()
      .then(state => {
        if (isDeviceOnline(state)) void dispatch(flushOfflineQueue());
      })
      .catch(() => undefined);

    return () => {
      unsubscribe();
      stop();
    };
  }, [dispatch]);

  return null;
};
