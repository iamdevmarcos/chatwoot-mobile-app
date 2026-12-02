import { isDeviceOnline } from '@/store/offline/networkReachability';

jest.mock('@react-native-community/netinfo', () => ({
  addEventListener: jest.fn(() => jest.fn()),
  fetch: jest.fn(),
}));

describe('isDeviceOnline', () => {
  it('treats a connected device with unknown reachability as online', () => {
    expect(isDeviceOnline({ isConnected: true, isInternetReachable: null })).toBe(true);
  });

  it('treats a missing connection as offline', () => {
    expect(isDeviceOnline({ isConnected: false, isInternetReachable: null })).toBe(false);
  });

  it('treats a connection that cannot reach the internet as offline', () => {
    expect(isDeviceOnline({ isConnected: true, isInternetReachable: false })).toBe(false);
  });
});
