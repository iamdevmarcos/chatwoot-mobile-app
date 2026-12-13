import {
  isRecorderPath,
  normalizeRecordedPath,
  playbackUri,
  recordedFileName,
  recordedTakeName,
} from '../recordedPath';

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

  it('names each pause-and-resume take without colliding with the upload file', () => {
    expect(recordedTakeName(2, 0, 'm4a')).toBe('audio-2-0.m4a');
    expect(recordedTakeName(2, 1, 'm4a')).toBe('audio-2-1.m4a');
    expect(isRecorderPath('file:///tmp/audio-2-0.m4a')).toBe(true);
    expect(isRecorderPath('/tmp/audio-2-0.m4a')).toBe(true);
    expect(isRecorderPath('Already stopped')).toBe(false);
  });

  it('strips the extra slash the Android recorder prefixes on an absolute path', () => {
    expect(normalizeRecordedPath('file:////data/user/0/cache/audio-0.aac', 'android')).toBe(
      '/data/user/0/cache/audio-0.aac',
    );
  });
});
