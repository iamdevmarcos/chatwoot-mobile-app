export const RECORDING_WAVE_MIN = 0.18;
export const RECORDING_METER_FLOOR_DB = -46;

const METER_SPAN_DB = -RECORDING_METER_FLOOR_DB;

export function meterToLevel(decibels: number | undefined): number {
  if (decibels == null || !Number.isFinite(decibels)) return RECORDING_WAVE_MIN;
  const clamped = Math.min(0, Math.max(RECORDING_METER_FLOOR_DB, decibels));
  const ratio = (clamped - RECORDING_METER_FLOOR_DB) / METER_SPAN_DB;
  return RECORDING_WAVE_MIN + ratio * (1 - RECORDING_WAVE_MIN);
}

export function appendRecordingLevel(levels: number[], next: number): number[] {
  return [...levels, next];
}

export function displayedRecordingMs(
  elapsedBeforeTake: number,
  takePosition: number | undefined,
): number {
  const position =
    takePosition != null && Number.isFinite(takePosition) && takePosition > 0 ? takePosition : 0;
  return elapsedBeforeTake + position;
}
