export const NORMAL_SPEED = 1;

const PLAYBACK_SPEEDS = [NORMAL_SPEED, 1.5, 2, 2.5, 3];

export function nextPlaybackSpeed(speed: number): number {
  return PLAYBACK_SPEEDS[(PLAYBACK_SPEEDS.indexOf(speed) + 1) % PLAYBACK_SPEEDS.length];
}
