import {
  formatVoiceClock,
  waveformHeights,
  waveformRatio,
  waveformSeek,
} from '../voiceWaveformModel';

describe('waveformHeights', () => {
  it('builds a stable speech-like shape for the same clip', () => {
    const first = waveformHeights('https://cdn.example/voice.ogg');
    const second = waveformHeights('https://cdn.example/voice.ogg');

    expect(first).toEqual(second);
    expect(first).toHaveLength(28);
    expect(first).not.toEqual(waveformHeights('https://cdn.example/other.ogg'));
    first.forEach(height => {
      expect(height).toBeGreaterThanOrEqual(0.22);
      expect(height).toBeLessThanOrEqual(1);
    });
  });
});

describe('formatVoiceClock', () => {
  it('renders elapsed time like a voice note', () => {
    expect(formatVoiceClock(0)).toBe('0:00');
    expect(formatVoiceClock(1500)).toBe('0:01');
    expect(formatVoiceClock(65_000)).toBe('1:05');
  });

  it('falls back when the position is not a duration', () => {
    expect(formatVoiceClock(Number.NaN)).toBe('0:00');
    expect(formatVoiceClock(-20)).toBe('0:00');
  });
});

describe('waveformSeek', () => {
  it('maps a touch on the bars to a position in the clip', () => {
    expect(waveformSeek(100, 200, 10_000)).toBe(5_000);
    expect(waveformRatio(2_500, 10_000)).toBe(0.25);
  });

  it('stays at the start when the clip length or the bar width is unknown', () => {
    expect(waveformSeek(40, 200, 0)).toBe(0);
    expect(waveformSeek(-10, 0, 10_000)).toBe(0);
    expect(waveformRatio(10, 0)).toBe(0);
  });
});
