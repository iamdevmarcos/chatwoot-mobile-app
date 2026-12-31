import AsyncStorage from '@react-native-async-storage/async-storage';

export const GUIDED_TOUR_STORAGE_KEY = 'guidedTourSeen';

const SEEN_VALUE = 'yes';

export async function hasSeenGuidedTour(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(GUIDED_TOUR_STORAGE_KEY)) === SEEN_VALUE;
  } catch {
    return true;
  }
}

export async function markGuidedTourSeen(): Promise<void> {
  try {
    await AsyncStorage.setItem(GUIDED_TOUR_STORAGE_KEY, SEEN_VALUE);
  } catch {
    return;
  }
}
