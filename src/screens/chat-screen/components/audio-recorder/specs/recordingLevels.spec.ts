import {
  RECORDING_WAVE_MIN,
  appendRecordingLevel,
  displayedRecordingMs,
  meterToLevel,
} from '../recordingLevels';

describe('recording meter', () => {
  it('maps silence and full scale onto the waveform', () => {
    expect(meterToLevel(undefined)).toBe(RECORDING_WAVE_MIN);
    expect(meterToLevel(Number.NaN)).toBe(RECORDING_WAVE_MIN);
    expect(meterToLevel(-160)).toBe(RECORDING_WAVE_MIN);
    expect(meterToLevel(0)).toBe(1);
  });

  it('keeps a scrolling history and a clock that survives a new take', () => {
    expect(appendRecordingLevel([0.2], 0.8)).toEqual([0.2, 0.8]);
    expect(displayedRecordingMs(4_000, undefined)).toBe(4_000);
    expect(displayedRecordingMs(4_000, 1_500)).toBe(5_500);
    expect(displayedRecordingMs(4_000, Number.NaN)).toBe(4_000);
  });
});
