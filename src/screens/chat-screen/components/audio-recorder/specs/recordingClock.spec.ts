import { formatRecordingClock } from '../recordingClock';

describe('formatRecordingClock', () => {
  it('formats a running recording as minutes and seconds', () => {
    expect(formatRecordingClock(0)).toBe('00:00');
    expect(formatRecordingClock(65_000)).toBe('01:05');
  });

  it('falls back when the recorder has not reported a position', () => {
    expect(formatRecordingClock(undefined)).toBe('00:00');
    expect(formatRecordingClock(Number.NaN)).toBe('00:00');
    expect(formatRecordingClock(-1)).toBe('00:00');
  });
});
