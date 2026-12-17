import AsyncStorage from '@react-native-async-storage/async-storage';

export const NOTIFICATION_TOUR_STORAGE_KEY = 'notificationTourSeen';

const SEEN_VALUE = 'yes';

export async function hasSeenNotificationTour(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(NOTIFICATION_TOUR_STORAGE_KEY)) === SEEN_VALUE;
  } catch {
    return true;
  }
}

export async function markNotificationTourSeen(): Promise<void> {
  try {
    await AsyncStorage.setItem(NOTIFICATION_TOUR_STORAGE_KEY, SEEN_VALUE);
  } catch {
    return;
  }
}
