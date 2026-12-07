export const WAVEFORM_BAR_COUNT = 28;
export const WAVEFORM_MIN_HEIGHT = 0.22;

export function waveformHeights(seed: string, count = WAVEFORM_BAR_COUNT): number[] {
  let hash = 2166136261;
  const source = seed || 'voice';
  for (let index = 0; index < source.length; index += 1) {
    hash ^= source.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  const heights: number[] = [];
  for (let index = 0; index < count; index += 1) {
    hash = Math.imul(hash ^ (hash >>> 16), 2246822507);
    hash = Math.imul(hash ^ (hash >>> 13), 3266489909);
    const unit = ((hash >>> 0) % 1000) / 1000;
    heights.push(WAVEFORM_MIN_HEIGHT + unit * (1 - WAVEFORM_MIN_HEIGHT));
  }
  return heights;
}

export function formatVoiceClock(milliseconds: number): string {
  if (!Number.isFinite(milliseconds) || milliseconds < 0) {
    return '0:00';
  }
  const totalSeconds = Math.floor(milliseconds / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export function waveformRatio(position: number, duration: number): number {
  'worklet';
  if (duration <= 0 || !Number.isFinite(position)) return 0;
  return Math.min(Math.max(position, 0), duration) / duration;
}

export function waveformSeek(touchX: number, width: number, duration: number): number {
  'worklet';
  if (width <= 0 || duration <= 0 || !Number.isFinite(touchX)) return 0;
  const ratio = Math.min(Math.max(touchX, 0), width) / width;
  return ratio * duration;
}
