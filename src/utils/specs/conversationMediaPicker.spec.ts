import type { Asset } from 'react-native-image-picker';

import type { Inbox } from '@/types/Inbox';

import {
  attachmentFileFromAsset,
  assetWithinUploadLimit,
  attachmentUploadLimit,
  filterValidMediaAssets,
  isVideoAsset,
} from '../conversationMediaPicker';

const MB = 1024 * 1024;

describe('conversationMediaPicker', () => {
  it('accepts assets within the upload limit', () => {
    expect(assetWithinUploadLimit({ fileSize: 5 * MB })).toBe(true);
  });

  it('rejects assets above the upload limit', () => {
    expect(assetWithinUploadLimit({ fileSize: 41 * MB })).toBe(false);
  });

  it('filters invalid assets and keeps valid ones', () => {
    const assets: Asset[] = [
      { fileSize: 2 * MB, uri: 'file:///ok.jpg' },
      { fileSize: 45 * MB, uri: 'file:///big.mp4' },
    ];
    expect(filterValidMediaAssets(assets)).toHaveLength(1);
  });

  it('allows 40MB attachments like the platform', () => {
    expect(attachmentUploadLimit({ channelType: 'Channel::Whatsapp' } as Inbox)).toBe(40);
  });

  it('limits twilio sms inboxes to 5MB', () => {
    const sms = { channelType: 'Channel::TwilioSms', medium: 'sms' } as Inbox;
    expect(attachmentUploadLimit(sms)).toBe(5);
    expect(assetWithinUploadLimit({ fileSize: 6 * MB }, attachmentUploadLimit(sms))).toBe(false);
  });

  it('detects video assets by mime or extension', () => {
    expect(isVideoAsset({ type: 'video/mp4', uri: 'file:///clip' })).toBe(true);
    expect(isVideoAsset({ fileName: 'take.mov', uri: 'file:///take.mov' })).toBe(true);
    expect(isVideoAsset({ type: 'image/jpeg', uri: 'file:///photo.jpg' })).toBe(false);
  });
});

describe('attachmentFileFromAsset', () => {
  it('keeps what the picker reported', () => {
    expect(
      attachmentFileFromAsset({
        uri: 'file:///a.jpg',
        type: 'image/jpeg',
        fileName: 'praia.jpg',
        fileSize: 10,
      }),
    ).toEqual({ uri: 'file:///a.jpg', type: 'image/jpeg', fileName: 'praia.jpg', fileSize: 10 });
  });

  it('fills the name and type the picker left out', () => {
    expect(attachmentFileFromAsset({ uri: 'file:///pasta/a.jpg' })).toMatchObject({
      type: 'application/octet-stream',
      fileName: 'a.jpg',
    });
  });
});
