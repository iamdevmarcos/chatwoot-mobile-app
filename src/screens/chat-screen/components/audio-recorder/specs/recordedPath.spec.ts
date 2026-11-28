import { normalizeRecordedPath, playbackUri, recordedFileName } from '../recordedPath';

describe('recorded audio paths', () => {
  it('builds a stable file name and an iOS playback uri', () => {
    expect(recordedFileName(2, 'm4a')).toBe('audio-2.m4a');
    expect(normalizeRecordedPath('file:///tmp/audio-2.m4a', 'ios')).toBe('/tmp/audio-2.m4a');
    expect(playbackUri('/tmp/audio-2.m4a', 'ios')).toBe('file:///tmp/audio-2.m4a');
  });

  it('keeps an Android cache path absolute and collapses duplicate slashes', () => {
    expect(normalizeRecordedPath('//data//cache//audio-1.aac', 'android')).toBe(
      '/data/cache/audio-1.aac',
    );
    expect(playbackUri('/data/cache/audio-1.aac', 'android')).toBe('/data/cache/audio-1.aac');
  });
});
