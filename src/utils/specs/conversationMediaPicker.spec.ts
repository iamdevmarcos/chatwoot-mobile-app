import type { Asset } from 'react-native-image-picker';

import {
  assetWithinUploadLimit,
  filterValidMediaAssets,
  isVideoAsset,
} from '../conversationMediaPicker';

const MB = 1024 * 1024;

describe('conversationMediaPicker', () => {
  it('accepts assets within the upload limit', () => {
    expect(assetWithinUploadLimit({ fileSize: 5 * MB })).toBe(true);
  });

  it('rejects assets above the upload limit', () => {
    expect(assetWithinUploadLimit({ fileSize: 25 * MB })).toBe(false);
  });

  it('filters invalid assets and keeps valid ones', () => {
    const assets: Asset[] = [
      { fileSize: 2 * MB, uri: 'file:///ok.jpg' },
      { fileSize: 30 * MB, uri: 'file:///big.mp4' },
    ];
    expect(filterValidMediaAssets(assets)).toHaveLength(1);
  });

  it('detects video assets by mime or extension', () => {
    expect(isVideoAsset({ type: 'video/mp4', uri: 'file:///clip' })).toBe(true);
    expect(isVideoAsset({ fileName: 'take.mov', uri: 'file:///take.mov' })).toBe(true);
    expect(isVideoAsset({ type: 'image/jpeg', uri: 'file:///photo.jpg' })).toBe(false);
  });
});