import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  NOTIFICATION_TOUR_STORAGE_KEY,
  hasSeenNotificationTour,
  markNotificationTourSeen,
} from '../notificationTourStorage';

describe('notification tour storage', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.restoreAllMocks();
  });

  it('starts as not seen and becomes seen once marked', async () => {
    expect(await hasSeenNotificationTour()).toBe(false);

    await markNotificationTourSeen();

    expect(await hasSeenNotificationTour()).toBe(true);
    expect(await AsyncStorage.getItem(NOTIFICATION_TOUR_STORAGE_KEY)).toBe('yes');
  });

  it('treats the tour as seen when storage cannot be read so it never loops', async () => {
    jest.spyOn(AsyncStorage, 'getItem').mockRejectedValueOnce(new Error('storage down'));

    expect(await hasSeenNotificationTour()).toBe(true);
  });
});
