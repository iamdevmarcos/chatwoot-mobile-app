import { storeListingUrl } from '../brandLinks';

describe('storeListingUrl', () => {
  it('opens the Play Store listing for the installed Android package', () => {
    expect(storeListingUrl('android', 'com.marcos.criachat')).toBe(
      'https://play.google.com/store/apps/details?id=com.marcos.criachat',
    );
  });

  it('falls back to the app package when Android has no application id', () => {
    expect(storeListingUrl('android', '')).toBe(
      'https://play.google.com/store/apps/details?id=com.marcos.criachat',
    );
  });

  it('opens the App Store search on iOS', () => {
    expect(storeListingUrl('ios', 'com.marcos.criachat')).toBe(
      'https://apps.apple.com/br/search?term=CriaChat',
    );
  });
});
